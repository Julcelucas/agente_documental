
import * as pdfjsLib from 'pdfjs-dist'
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { useRef, useState } from 'react'
import { createWorker } from 'tesseract.js'
import { supabase } from '../../lib/supabase'
import {
  Upload,
  FileText,
  X,
  ShieldCheck,
  ScanText,
  CircleAlert,
} from 'lucide-react'

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker

const API_URL = 'http://localhost:3000'
const TAMANHO_MAXIMO = 10 * 1024 * 1024
const ESCALA_PDF = 2.5
const RESOLUCAO_MAXIMA = 3000

async function extrairTextoPDF(file) {
  const buffer = await file.arrayBuffer()
  const pdf = await pdfjsLib.getDocument({ data: buffer }).promise
  const textos = []

  for (let numero = 1; numero <= pdf.numPages; numero++) {
    const pagina = await pdf.getPage(numero)
    const conteudo = await pagina.getTextContent()

    const textoPagina = conteudo.items
      .map((item) => ('str' in item ? item.str : ''))
      .join(' ')
      .trim()

    if (textoPagina) {
      textos.push(`--- Página ${numero} ---\n${textoPagina}`)
    }
  }

  return textos.join('\n\n').trim()
}

async function prepararImagemOCR(origem) {
  let imagem

  if (origem instanceof HTMLCanvasElement) {
    imagem = origem
  } else {
    imagem = await createImageBitmap(origem)
  }

  const larguraOriginal = imagem.width
  const alturaOriginal = imagem.height
  const maiorDimensao = Math.max(larguraOriginal, alturaOriginal)

  const escala = Math.min(2, RESOLUCAO_MAXIMA / maiorDimensao)
  const largura = Math.max(1, Math.round(larguraOriginal * escala))
  const altura = Math.max(1, Math.round(alturaOriginal * escala))

  const canvas = document.createElement('canvas')
  const contexto = canvas.getContext('2d', {
    willReadFrequently: true,
  })

  if (!contexto) {
    if (imagem !== origem) imagem.close()
    throw new Error('Não foi possível preparar a imagem para OCR.')
  }

  canvas.width = largura
  canvas.height = altura
  contexto.drawImage(imagem, 0, 0, largura, altura)

  if (imagem !== origem) imagem.close()

  const dados = contexto.getImageData(0, 0, largura, altura)
  const pixels = dados.data
  const contraste = 1.2
  const fator =
    (259 * (contraste * 255 + 255)) /
    (255 * (259 - contraste * 255))

  for (let i = 0; i < pixels.length; i += 4) {
    const cinzento =
      0.299 * pixels[i] +
      0.587 * pixels[i + 1] +
      0.114 * pixels[i + 2]

    const valor = Math.max(
      0,
      Math.min(255, fator * (cinzento - 128) + 128),
    )

    pixels[i] = valor
    pixels[i + 1] = valor
    pixels[i + 2] = valor
  }

  contexto.putImageData(dados, 0, 0)
  return canvas
}

async function criarWorkerOCR(aoProgredir) {
  return createWorker('por+eng', 1, {
    logger: (info) => {
      if (info.status === 'recognizing text') {
        aoProgredir(Math.round(info.progress * 100))
      }
    },
  })
}

async function reconhecerImagemOCR(worker, imagem) {
  const imagemPreparada = await prepararImagemOCR(imagem)

  try {
    const { data } = await worker.recognize(imagemPreparada)
    return data.text.trim()
  } finally {
    imagemPreparada.width = 0
    imagemPreparada.height = 0
  }
}

async function reconhecerPDFOCR(file, worker, aoAtualizarPagina) {
  const buffer = await file.arrayBuffer()
  const pdf = await pdfjsLib.getDocument({ data: buffer }).promise
  const textos = []

  for (let numero = 1; numero <= pdf.numPages; numero++) {
    aoAtualizarPagina(0, numero, pdf.numPages)

    const pagina = await pdf.getPage(numero)
    const viewport = pagina.getViewport({ scale: ESCALA_PDF })
    const canvas = document.createElement('canvas')
    const contexto = canvas.getContext('2d')

    if (!contexto) {
      throw new Error('Não foi possível preparar a página para OCR.')
    }

    canvas.width = Math.ceil(viewport.width)
    canvas.height = Math.ceil(viewport.height)

    await pagina.render({
      canvasContext: contexto,
      viewport,
    }).promise

    try {
      const texto = await reconhecerImagemOCR(worker, canvas)
      textos.push(`--- Página ${numero} ---\n${texto}`)
    } finally {
      canvas.width = 0
      canvas.height = 0
    }
  }

  return textos.join('\n\n').trim()
}

export default function DocumentUpload() {
  const inputRef = useRef(null)
  const dragDepth = useRef(0)

  const [ficheiro, setFicheiro] = useState(null)
  const [erro, setErro] = useState('')
  const [textoExtraido, setTextoExtraido] = useState('')
  const [aExtrair, setAExtrair] = useState(false)
  const [aAnalisar, setAAnalisar] = useState(false)
  const [progressoOCR, setProgressoOCR] = useState(0)
  const [paginaOCR, setPaginaOCR] = useState('')
  const [resultadoAnalise, setResultadoAnalise] = useState(null)
  const [aArrastar, setAArrastar] = useState(false)

  const ocupado = aExtrair || aAnalisar
  const textoDisponivel = Boolean(textoExtraido.trim())

  function selecionarFicheiro(file) {
    if (ocupado || !file) return

    setErro('')
    setTextoExtraido('')
    setResultadoAnalise(null)
    setProgressoOCR(0)
    setPaginaOCR('')

    const extensaoValida = /\.(pdf|jpe?g|png)$/i.test(file.name)
    const tipoValido = [
      'application/pdf',
      'image/jpeg',
      'image/png',
    ].includes(file.type)

    if (!extensaoValida || !tipoValido) {
      setFicheiro(null)
      setErro('Formato não suportado. Selecione um PDF, JPG ou PNG.')
      return
    }

    if (file.size === 0) {
      setFicheiro(null)
      setErro('O ficheiro está vazio.')
      return
    }

    if (file.size > TAMANHO_MAXIMO) {
      setFicheiro(null)
      setErro('O ficheiro não pode ultrapassar 10 MB.')
      return
    }

    setFicheiro(file)
  }

  async function analisarDocumento() {
    if (!ficheiro || ocupado || textoDisponivel) {
      return
    }

    setErro('')
    setTextoExtraido('')
    setResultadoAnalise(null)
    setProgressoOCR(0)
    setPaginaOCR('')
    setAExtrair(true)

    let worker = null

    try {
      let texto = ''

      if (ficheiro.type === 'application/pdf') {
        texto = await extrairTextoPDF(ficheiro)
      }

      if (!texto.trim()) {
        worker = await criarWorkerOCR(setProgressoOCR)

        if (ficheiro.type === 'application/pdf') {
          texto = await reconhecerPDFOCR(
            ficheiro,
            worker,
            (progresso, pagina, total) => {
              setProgressoOCR(progresso)

              if (pagina && total) {
                setPaginaOCR(`Página ${pagina} de ${total}`)
              }
            },
          )
        } else {
          texto = await reconhecerImagemOCR(worker, ficheiro)
        }
      }

      if (!texto.trim()) {
        setErro(
          'Não foi possível reconhecer texto neste documento. Tente utilizar uma imagem mais nítida.',
        )
        return
      }

      setTextoExtraido(texto)
    } catch (error) {
      console.error('Erro no processamento documental:', error)

      setErro(
        error.message ||
          'Não foi possível processar o documento. Verifique o ficheiro e tente novamente.',
      )
    } finally {
      if (worker) {
        try {
          await worker.terminate()
        } catch (error) {
          console.error('Erro ao terminar o worker OCR:', error)
        }
      }

      setAExtrair(false)
      setPaginaOCR('')
    }
  }

  async function analisarTextoComGemini() {
    if (!ficheiro || !textoDisponivel || ocupado || resultadoAnalise) {
      return
    }

    setErro('')
    setAAnalisar(true)

    try {
      const {
        data: { session },
        error: erroSessao,
      } = await supabase.auth.getSession()

      if (erroSessao || !session?.access_token) {
        throw new Error(
          'A sua sessão expirou. Inicie sessão novamente.',
        )
      }

      const dados = new FormData()
      dados.append('documento', ficheiro)
      dados.append('texto', textoExtraido)
      dados.append('nomeArquivo', ficheiro.name)

      const resposta = await fetch(
        `${API_URL}/api/documentos/analisar-texto`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${session.access_token}`,
          },
          body: dados,
        },
      )

      const resultado = await resposta.json()

      if (!resposta.ok || !resultado.sucesso) {
        throw new Error(
          resultado.mensagem || 'Não foi possível analisar o documento.',
        )
      }

      if (!resultado.analise) {
        throw new Error(
          'A análise terminou sem devolver os resultados esperados.',
        )
      }

      setResultadoAnalise(resultado.analise)
    } catch (error) {
      console.error('Erro na análise documental:', error)

      setErro(
        error instanceof TypeError
          ? 'Não foi possível contactar o backend. Confirme se o servidor está ativo.'
          : error.message || 'Ocorreu um erro durante a análise documental.',
      )
    } finally {
      setAAnalisar(false)
    }
  }

  function formatarTamanho(bytes) {
    return bytes < 1024 * 1024
      ? `${(bytes / 1024).toFixed(0)} KB`
      : `${(bytes / (1024 * 1024)).toFixed(2)} MB`
  }

  function removerFicheiro() {
    if (ocupado) return

    setFicheiro(null)
    setTextoExtraido('')
    setResultadoAnalise(null)
    setErro('')
    setProgressoOCR(0)
    setPaginaOCR('')

    if (inputRef.current) {
      inputRef.current.value = ''
    }
  }

  function iniciarArrasto(event) {
    event.preventDefault()
    if (ocupado) return

    dragDepth.current += 1
    setAArrastar(true)
  }

  function terminarArrasto(event) {
    event.preventDefault()
    dragDepth.current -= 1

    if (dragDepth.current <= 0) {
      dragDepth.current = 0
      setAArrastar(false)
    }
  }

  function largarFicheiro(event) {
    event.preventDefault()
    dragDepth.current = 0
    setAArrastar(false)

    if (!ocupado) {
      selecionarFicheiro(event.dataTransfer.files?.[0])
    }
  }

  return (
    <section className="mt-8 w-full max-w-4xl space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-slate-900">
          Carregar documento
        </h3>
        <p className="mt-1 text-sm text-slate-500">
          Siga as duas etapas para processar o documento com a LEIA.
        </p>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
        className="hidden"
        disabled={ocupado}
        onChange={(event) => {
          selecionarFicheiro(event.target.files?.[0])
          event.target.value = ''
        }}
      />

      <div
        role="button"
        tabIndex={ocupado ? -1 : 0}
        aria-disabled={ocupado}
        onClick={() => {
          if (!ocupado) inputRef.current?.click()
        }}
        onKeyDown={(event) => {
          if (
            !ocupado &&
            (event.key === 'Enter' || event.key === ' ')
          ) {
            event.preventDefault()
            inputRef.current?.click()
          }
        }}
        onDragEnter={iniciarArrasto}
        onDragOver={(event) => {
          event.preventDefault()
          event.dataTransfer.dropEffect = ocupado ? 'none' : 'copy'
        }}
        onDragLeave={terminarArrasto}
        onDrop={largarFicheiro}
        className={`group rounded-2xl border-2 border-dashed px-6 py-12 text-center transition-all duration-200 ${
          ocupado
            ? 'cursor-not-allowed border-slate-200 bg-slate-50 opacity-60'
            : aArrastar
              ? 'scale-[1.01] cursor-pointer border-blue-600 bg-blue-100'
              : 'cursor-pointer border-slate-300 bg-white hover:border-blue-400 hover:bg-blue-50/50'
        }`}
      >
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
          <Upload size={28} />
        </div>

        <p className="mt-4 font-semibold text-slate-800">
          {ocupado
            ? 'A processar o documento...'
            : aArrastar
              ? 'Solte o documento aqui!'
              : 'Clique para selecionar ou arraste o ficheiro'}
        </p>

        <p className="mt-2 text-sm text-slate-500">
          Formatos aceites: PDF, JPG e PNG · Máximo 10 MB
        </p>
      </div>

      {erro && (
        <p
          role="alert"
          className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
        >
          {erro}
        </p>
      )}

      {ficheiro && (
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center gap-3">
            <FileText className="shrink-0 text-blue-600" size={28} />

            <div className="min-w-0 flex-1">
              <p className="break-words text-sm font-semibold text-slate-800">
                {ficheiro.name}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {formatarTamanho(ficheiro.size)}
              </p>
            </div>

            <button
              type="button"
              aria-label="Remover ficheiro"
              onClick={removerFicheiro}
              disabled={ocupado}
              className="shrink-0 rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <X size={18} />
            </button>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={analisarDocumento}
              disabled={!ficheiro || ocupado || textoDisponivel}
              className="flex items-center justify-center gap-2 rounded-xl border border-blue-200 bg-white px-4 py-3 text-sm font-semibold text-blue-700 transition-colors hover:bg-blue-50 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-400"
            >
              <ScanText size={18} />
              {aExtrair
                ? 'A extrair texto...'
                : textoDisponivel
                  ? 'Texto extraído'
                  : '1. Extrair texto / OCR'}
            </button>

            <button
              type="button"
              onClick={analisarTextoComGemini}
              disabled={
                !ficheiro ||
                !textoDisponivel ||
                ocupado ||
                Boolean(resultadoAnalise)
              }
              className="flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              <ScanText size={18} />
              {aAnalisar
                ? 'A analisar com IA...'
                : resultadoAnalise
                  ? 'Análise concluída'
                  : '2. Analisar com IA'}
            </button>
          </div>

          {aExtrair && (
            <div className="mt-4 space-y-2">
              <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-blue-600 transition-all"
                  style={{ width: `${progressoOCR}%` }}
                />
              </div>

              <p className="text-sm text-slate-500">
                {paginaOCR || 'A preparar a extração de texto...'}
                {progressoOCR > 0 ? ` (${progressoOCR}%)` : ''}
              </p>
            </div>
          )}

          {aAnalisar && (
            <p className="mt-3 text-sm text-indigo-700">
              A LEIA está a analisar o conteúdo. O documento só será guardado
              após a análise terminar com sucesso.
            </p>
          )}
        </div>
      )}

      {textoDisponivel && (
        <>
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
            <div className="flex items-center gap-3">
              <ShieldCheck size={22} className="text-emerald-600" />
              <div>
                <h4 className="font-semibold text-emerald-900">
                  Extração concluída
                </h4>
                <p className="mt-1 text-sm text-emerald-700">
                  O texto está pronto para análise inteligente.
                </p>
              </div>
            </div>
          </div>

          {resultadoAnalise && (
            <div className="space-y-5 rounded-xl border border-indigo-200 bg-indigo-50/50 p-5">
              <div className="flex items-center gap-2">
                <ScanText size={21} className="text-indigo-600" />
                <h4 className="font-semibold text-slate-900">
                  Análise inteligente concluída
                </h4>
              </div>

              <div>
                <p className="text-sm text-slate-500">Tipo de documento</p>
                <p className="mt-1 font-medium text-slate-800">
                  {resultadoAnalise.tipo_documento || 'Não identificado'}
                </p>
              </div>

              <div>
                <p className="text-sm text-slate-500">Resumo</p>
                <p className="mt-1 text-sm leading-6 text-slate-700">
                  {resultadoAnalise.resumo || 'Sem resumo disponível.'}
                </p>
              </div>

              {resultadoAnalise.verificacao_autenticidade && (
                <div className="rounded-lg border border-slate-200 bg-white p-4">
                  <h5 className="font-medium text-slate-800">
                    Verificação de autenticidade
                  </h5>
                  <p className="mt-2 text-sm text-slate-700">
                    Estado:{' '}
                    {resultadoAnalise.verificacao_autenticidade.estado ||
                      'Não verificado'}
                  </p>
                  <p className="mt-1 text-sm leading-6 text-slate-600">
                    {resultadoAnalise.verificacao_autenticidade.motivo ||
                      'Não foi fornecido um motivo.'}
                  </p>
                  <p className="mt-3 text-xs text-slate-500">
                    Esta análise não confirma, por si só, a autenticidade
                    do documento.
                  </p>
                </div>
              )}

              {Array.isArray(resultadoAnalise.alertas) &&
                resultadoAnalise.alertas.length > 0 && (
                  <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
                    <div className="flex items-center gap-2">
                      <CircleAlert size={18} className="text-amber-600" />
                      <h5 className="font-medium text-amber-800">
                        Alertas para revisão
                      </h5>
                    </div>
                    <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-amber-900">
                      {resultadoAnalise.alertas.map((alerta, index) => (
                        <li key={index}>{alerta}</li>
                      ))}
                    </ul>
                  </div>
                )}
            </div>
          )}

          {resultadoAnalise?.verificacao_regras && (
            <div
              className={`rounded-xl border p-5 ${
                resultadoAnalise.verificacao_regras.estado === 'requer_revisao'
                  ? 'border-amber-200 bg-amber-50/50'
                  : 'border-emerald-200 bg-emerald-50/50'
              }`}
            >
              <div className="flex items-center gap-3">
                {resultadoAnalise.verificacao_regras.estado ===
                'requer_revisao' ? (
                  <CircleAlert size={22} className="text-amber-600" />
                ) : (
                  <ShieldCheck size={22} className="text-emerald-600" />
                )}

                <div>
                  <h4 className="font-semibold text-slate-900">
                    Verificação automática
                  </h4>
                  <p className="mt-1 text-sm font-medium">
                    {resultadoAnalise.verificacao_regras.estado ===
                    'requer_revisao'
                      ? 'Requer revisão humana'
                      : 'Sem alertas automáticos'}
                  </p>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-lg bg-white p-4">
                  <p className="text-sm text-slate-500">Campos analisados</p>
                  <p className="mt-1 text-2xl font-semibold text-slate-900">
                    {resultadoAnalise.verificacao_regras.total_campos ?? 0}
                  </p>
                </div>
                <div className="rounded-lg bg-white p-4">
                  <p className="text-sm text-slate-500">Campos para revisão</p>
                  <p className="mt-1 text-2xl font-semibold text-slate-900">
                    {resultadoAnalise.verificacao_regras.total_campos_para_revisao ??
                      0}
                  </p>
                </div>
                <div className="rounded-lg bg-white p-4">
                  <p className="text-sm text-slate-500">Problemas de OCR</p>
                  <p className="mt-1 text-2xl font-semibold text-slate-900">
                    {Array.isArray(resultadoAnalise.problemas_ocr)
                      ? resultadoAnalise.problemas_ocr.length
                      : 0}
                  </p>
                </div>
              </div>

              {Array.isArray(
                resultadoAnalise.verificacao_regras.campos_para_revisao,
              ) &&
                resultadoAnalise.verificacao_regras.campos_para_revisao.length >
                  0 && (
                  <div className="mt-4 rounded-lg border border-amber-200 bg-white p-4">
                    <h5 className="font-medium text-slate-900">
                      Campos que precisam de atenção
                    </h5>
                    <ul className="mt-3 space-y-3">
                      {resultadoAnalise.verificacao_regras.campos_para_revisao.map(
                        (campo, index) => (
                          <li key={`${campo.nome}-${index}`}>
                            <p className="text-sm font-medium text-slate-800">
                              {campo.nome}
                            </p>
                            <ul className="mt-1 list-disc pl-5 text-sm text-slate-600">
                              {(Array.isArray(campo.motivos)
                                ? campo.motivos
                                : []
                              ).map((motivo, motivoIndex) => (
                                <li key={motivoIndex}>{motivo}</li>
                              ))}
                            </ul>
                          </li>
                        ),
                      )}
                    </ul>
                  </div>
                )}

              {Array.isArray(resultadoAnalise.problemas_ocr) &&
                resultadoAnalise.problemas_ocr.length > 0 && (
                  <div className="mt-4 rounded-lg border border-orange-200 bg-white p-4">
                    <h5 className="font-semibold text-slate-900">
                      Problemas de OCR identificados
                    </h5>

                    <div className="mt-4 space-y-4">
                      {resultadoAnalise.problemas_ocr.map(
                        (problema, index) => (
                          <div
                            key={`${problema.termo_observado || 'ocr'}-${index}`}
                            className="rounded-lg border border-orange-100 bg-orange-50/50 p-4"
                          >
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                              <div>
                                <p className="text-xs text-slate-500">
                                  Termo observado
                                </p>
                                <p className="mt-1 break-words text-sm font-semibold text-orange-800">
                                  {problema.termo_observado ||
                                    'Não especificado'}
                                </p>
                              </div>
                              <div>
                                <p className="text-xs text-slate-500">
                                  Correção sugerida
                                </p>
                                <p className="mt-1 break-words text-sm font-semibold text-emerald-700">
                                  {problema.correcao_sugerida ||
                                    'Sem sugestão'}
                                </p>
                              </div>
                            </div>

                            {problema.evidencia && (
                              <div className="mt-3 rounded-md bg-white p-3">
                                <p className="text-xs font-semibold text-slate-700">
                                  Excerto do documento
                                </p>
                                <p className="mt-1 break-words text-sm leading-6 text-slate-600">
                                  {problema.evidencia}
                                </p>
                              </div>
                            )}

                            <div className="mt-3 flex flex-wrap gap-4 text-xs text-slate-500">
                              {problema.pagina_origem != null && (
                                <span>
                                  <strong>Página:</strong>{' '}
                                  {problema.pagina_origem}
                                </span>
                              )}
                              {problema.confianca && (
                                <span>
                                  <strong>Confiança:</strong>{' '}
                                  {problema.confianca}
                                </span>
                              )}
                            </div>

                            {problema.motivo && (
                              <p className="mt-3 text-sm leading-6 text-slate-600">
                                <strong>Motivo:</strong> {problema.motivo}
                              </p>
                            )}
                          </div>
                        ),
                      )}
                    </div>
                  </div>
                )}

              <p className="mt-4 text-xs leading-5 text-slate-500">
                A verificação automática identifica possíveis problemas,
                mas não comprova a autenticidade nem garante que toda a
                informação esteja correta. As correções sugeridas devem ser
                validadas por uma pessoa.
              </p>
            </div>
          )}

          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div className="flex items-center gap-2 border-b border-slate-100 p-4">
              <FileText size={20} className="text-blue-600" />
              <h4 className="font-semibold text-slate-900">
                Texto extraído
              </h4>
            </div>
            <pre className="max-h-80 overflow-auto whitespace-pre-wrap break-words p-4 text-sm leading-6 text-slate-600">
              {textoExtraido}
            </pre>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h4 className="font-semibold text-slate-900">
              Campos identificados
            </h4>
            <p className="mt-1 text-sm text-slate-500">
              Dados extraídos pela LEIA e respetivo estado de verificação.
            </p>

            {resultadoAnalise?.campos?.length > 0 ? (
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                {resultadoAnalise.campos.map((campo, index) => {
                  const estado = campo.estado_verificacao
                  const motivos = Array.isArray(campo.motivos_revisao)
                    ? campo.motivos_revisao
                    : []

                  const requerRevisao =
                    estado === 'requer_revisao' ||
                    campo.requer_revisao === true

                  const naoVerificavel =
                    estado === 'nao_foi_possivel_verificar'

                  const estadoVisual = naoVerificavel
                    ? {
                        texto: 'Não foi possível verificar',
                        classes: 'bg-slate-100 text-slate-700',
                      }
                    : requerRevisao
                      ? {
                          texto: 'Requer revisão humana',
                          classes: 'bg-amber-100 text-amber-800',
                        }
                      : estado === 'sem_alertas_detectados'
                        ? {
                            texto: 'Sem alertas detectados',
                            classes: 'bg-emerald-100 text-emerald-800',
                          }
                        : {
                            texto: 'Estado não disponível',
                            classes: 'bg-slate-100 text-slate-600',
                          }

                  return (
                    <div
                      key={`${campo.nome || 'campo'}-${index}`}
                      className="rounded-lg border border-slate-200 p-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <p className="text-sm font-medium text-slate-500">
                          {campo.nome || 'Campo sem nome'}
                        </p>
                        <span
                          className={`rounded-full px-2 py-1 text-xs font-medium ${estadoVisual.classes}`}
                        >
                          {estadoVisual.texto}
                        </span>
                      </div>

                      <p className="mt-3 break-words text-sm font-semibold text-slate-800">
                        {campo.valor || 'Não identificado'}
                      </p>

                      {campo.confianca && (
                        <p className="mt-2 text-xs text-slate-500">
                          Confiança da extração: {campo.confianca}
                        </p>
                      )}

                      {motivos.length > 0 && (
                        <div className="mt-3 rounded-md bg-amber-50 p-3">
                          <p className="text-xs font-semibold text-amber-900">
                            Motivos para revisão
                          </p>
                          <ul className="mt-1 list-disc space-y-1 pl-4">
                            {motivos.map((motivo, motivoIndex) => (
                              <li
                                key={`${motivo}-${motivoIndex}`}
                                className="text-xs text-amber-800"
                              >
                                {motivo}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {!requerRevisao && !naoVerificavel && (
                        <p className="mt-3 text-xs text-slate-500">
                          O campo não acionou as regras automáticas de revisão.
                          Isto não confirma que o valor esteja correto.
                        </p>
                      )}
                    </div>
                  )
                })}
              </div>
            ) : (
              <div className="mt-4 rounded-lg border border-dashed border-slate-300 p-5 text-center">
                <p className="text-sm text-slate-500">
                  {resultadoAnalise
                    ? 'A IA não identificou campos estruturados neste documento.'
                    : 'Os campos aparecerão aqui após a análise inteligente.'}
                </p>
              </div>
            )}
          </div>
        </>
      )}
    </section>
  )
}
