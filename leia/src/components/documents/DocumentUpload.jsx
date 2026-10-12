
import * as pdfjsLib from 'pdfjs-dist'
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { useRef, useState } from 'react'
import { Upload, FileText, X, ShieldCheck } from 'lucide-react'

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker

async function extrairTextoPDF(file) {
  const buffer = await file.arrayBuffer()
  const pdf = await pdfjsLib.getDocument({ data: buffer }).promise

  let textoCompleto = ''

  for (let numero = 1; numero <= pdf.numPages; numero++) {
    const pagina = await pdf.getPage(numero)
    const conteudo = await pagina.getTextContent()

    const textoPagina = conteudo.items
      .map((item) => ('str' in item ? item.str : ''))
      .join(' ')

    textoCompleto += `\n\n--- Página ${numero} ---\n${textoPagina}`
  }

  return textoCompleto.trim()
}

export default function DocumentUpload() {
  const inputRef = useRef(null)
  const dragDepth = useRef(0)

  const [ficheiro, setFicheiro] = useState(null)
  const [erro, setErro] = useState('')
  const [textoExtraido, setTextoExtraido] = useState('')
  const [aExtrair, setAExtrair] = useState(false)
  const [aArrastar, setAArrastar] = useState(false)

  function selecionarFicheiro(file) {
    setErro('')
    setTextoExtraido('')

    if (!file) return

    const extensaoValida = /\.(pdf|jpe?g|png)$/i.test(file.name)

    if (!extensaoValida) {
      setErro('Formato não suportado. Selecione um PDF, JPG ou PNG.')
      return
    }

    if (file.size > 10 * 1024 * 1024) {
      setErro('O ficheiro não pode ultrapassar 10 MB.')
      return
    }

    setFicheiro(file)
  }

  async function analisarDocumento() {
    if (!ficheiro || aExtrair) return

    if (!ficheiro.name.toLowerCase().endsWith('.pdf')) {
      setErro('Nesta etapa, a extração de texto está disponível apenas para PDF.')
      return
    }

    setErro('')
    setTextoExtraido('')
    setAExtrair(true)

    try {
      const texto = await extrairTextoPDF(ficheiro)

      if (!texto) {
        setErro(
          'Não foi encontrado texto neste PDF. Pode ser um documento digitalizado que necessita de OCR.',
        )
        return
      }

      setTextoExtraido(texto)
    } catch (error) {
      console.error('Erro ao extrair texto do PDF:', error)
      setErro('Não foi possível ler este PDF. Verifique se o ficheiro está válido.')
    } finally {
      setAExtrair(false)
    }
  }

  function formatarTamanho(bytes) {
    return bytes < 1024 * 1024
      ? `${(bytes / 1024).toFixed(0)} KB`
      : `${(bytes / (1024 * 1024)).toFixed(2)} MB`
  }

  function removerFicheiro() {
    setFicheiro(null)
    setTextoExtraido('')
    setErro('')

    if (inputRef.current) {
      inputRef.current.value = ''
    }
  }

  function iniciarArrasto(event) {
    event.preventDefault()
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

    selecionarFicheiro(event.dataTransfer.files?.[0])
  }

  const ficheiroPDF = ficheiro?.name.toLowerCase().endsWith('.pdf')

  return (
    <section className="mt-8 w-full max-w-3xl">
      <div className="mb-4">
        <h3 className="text-lg font-semibold text-slate-900">
          Carregar documento
        </h3>
        <p className="mt-1 text-sm text-slate-500">
          Selecione um documento para preparar a análise.
        </p>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
        className="hidden"
        onChange={(event) => {
          selecionarFicheiro(event.target.files?.[0])
          event.target.value = ''
        }}
      />

      <div
        role="button"
        tabIndex={0}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault()
            inputRef.current?.click()
          }
        }}
        onDragEnter={iniciarArrasto}
        onDragOver={(event) => {
          event.preventDefault()
          event.dataTransfer.dropEffect = 'copy'
        }}
        onDragLeave={terminarArrasto}
        onDrop={largarFicheiro}
        className={`group cursor-pointer rounded-2xl border-2 border-dashed px-6 py-12 text-center transition-all duration-200 ease-in-out ${
          aArrastar
            ? 'scale-[1.01] border-blue-600 bg-blue-100 shadow-lg shadow-blue-100'
            : 'border-slate-300 bg-white hover:border-blue-400 hover:bg-blue-50/50'
        }`}
      >
        <div
          className={`mx-auto flex h-14 w-14 items-center justify-center rounded-2xl transition-all duration-200 ${
            aArrastar
              ? 'scale-110 bg-blue-600 text-white'
              : 'bg-blue-50 text-blue-600 group-hover:bg-blue-100'
          }`}
        >
          <Upload size={28} />
        </div>

        <p
          className={`mt-4 font-semibold transition-colors ${
            aArrastar ? 'text-blue-700' : 'text-slate-800'
          }`}
        >
          {aArrastar
            ? 'Solte o documento aqui!'
            : 'Clique para selecionar ou arraste o ficheiro'}
        </p>

        <p className="mt-2 text-sm text-slate-500">
          {aArrastar
            ? 'Solte para carregar o documento'
            : 'Formatos aceites: PDF, JPG e PNG · Máximo 10 MB'}
        </p>
      </div>

      {erro && (
        <p role="alert" className="mt-3 text-sm text-red-600">
          {erro}
        </p>
      )}

      {ficheiro && (
        <div className="mt-4 rounded-xl border border-slate-200 bg-white p-4">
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
              className="shrink-0 rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X size={18} />
            </button>
          </div>

          <div className="mt-4 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={analisarDocumento}
              disabled={aExtrair || !ficheiroPDF}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              <FileText size={18} />
              {aExtrair
                ? 'A extrair texto...'
                : ficheiroPDF
                  ? 'Extrair texto do PDF'
                  : 'A extração está disponível apenas para PDF'}
            </button>
          </div>
        </div>
      )}

      {textoExtraido && (
        <div className="mt-5 rounded-xl border border-slate-200 bg-white p-5">
          <div className="mb-3 flex items-center gap-2">
            <ShieldCheck size={20} className="text-emerald-600" />
            <h4 className="font-semibold text-slate-900">
              Texto extraído
            </h4>
          </div>

          <pre className="max-h-96 overflow-auto whitespace-pre-wrap break-words text-sm leading-6 text-slate-600">
            {textoExtraido}
          </pre>
        </div>
      )}

      <div className="mt-4 flex items-start gap-2 text-xs text-slate-500">
        <ShieldCheck size={16} className="shrink-0 text-emerald-600" />
        <p>
          O PDF é processado localmente no navegador. A extração de texto
          não confirma a autenticidade do documento.
        </p>
      </div>
    </section>
  )
}
