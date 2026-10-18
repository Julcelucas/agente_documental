
import { useCallback, useEffect, useState } from 'react'
import {
  Files,
  FileText,
  Search,
  RefreshCw,
  LoaderCircle,
  CircleAlert,
  Clock3,
  CheckCircle2,
  AlertTriangle,
  Eye,
} from 'lucide-react'

import { supabase } from '../../lib/supabase'

const API_URL = 'http://localhost:3000'

const estados = {
  todos: { label: 'Todos os processos' },
  pendente: {
    label: 'Pendente',
    estilo: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  },
  em_processamento: {
    label: 'Em análise',
    estilo: 'bg-blue-50 text-blue-700 ring-blue-600/20',
  },
  analisado: {
    label: 'Analisado',
    estilo: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  },
  concluido: {
    label: 'Concluído',
    estilo: 'bg-green-50 text-green-700 ring-green-600/20',
  },
  em_revisao: {
    label: 'Requer revisão',
    estilo: 'bg-rose-50 text-rose-700 ring-rose-600/20',
  },
  erro: {
    label: 'Erro',
    estilo: 'bg-red-50 text-red-700 ring-red-600/20',
  },
}

function formatarData(data) {
  if (!data) return '—'

  const dataValida = new Date(data)

  if (Number.isNaN(dataValida.getTime())) return '—'

  return new Intl.DateTimeFormat('pt-PT', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(dataValida)
}

function obterIcone(estado) {
  if (estado === 'analisado' || estado === 'concluido') {
    return CheckCircle2
  }

  if (estado === 'em_revisao' || estado === 'erro') {
    return AlertTriangle
  }

  if (estado === 'em_processamento') {
    return LoaderCircle
  }

  return Clock3
}

export default function Processes() {
  const [documentos, setDocumentos] = useState([])
  const [pesquisa, setPesquisa] = useState('')
  const [filtroEstado, setFiltroEstado] = useState('todos')
  const [aCarregar, setACarregar] = useState(true)
  const [aAtualizar, setAAtualizar] = useState(false)
  const [erro, setErro] = useState('')
  const [documentoSelecionado, setDocumentoSelecionado] = useState(null)
const [aCarregarDetalhes, setACarregarDetalhes] = useState(false)
const [erroDetalhes, setErroDetalhes] = useState('')

  const carregarDocumentos = useCallback(async (atualizacao = false) => {
    if (atualizacao) {
      setAAtualizar(true)
    } else {
      setACarregar(true)
    }

    try {
      const {
        data: { session },
        error: erroSessao,
      } = await supabase.auth.getSession()

      if (erroSessao) {
        throw new Error('Não foi possível verificar a sessão.')
      }

      if (!session?.access_token) {
        throw new Error('A sessão expirou. Inicia sessão novamente.')
      }

      const resposta = await fetch(`${API_URL}/api/documentos`, {
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      })

      const resultado = await resposta.json()

      if (!resposta.ok || !resultado.sucesso) {
        throw new Error(
          resultado.mensagem || 'Não foi possível carregar os processos.',
        )
      }

      setDocumentos(resultado.documentos || [])
      setErro('')
    } catch (error) {
      setErro(
        error instanceof TypeError
          ? 'Não foi possível contactar a API da LEIA.'
          : error.message,
      )
    } finally {
      setACarregar(false)
      setAAtualizar(false)
    }
  }, [])

  
  const abrirDetalhes = async (documentoId) => {
    setACarregarDetalhes(true)
    setErroDetalhes('')
    setDocumentoSelecionado(null)

    try {
      const {
        data: { session },
        error: erroSessao,
      } = await supabase.auth.getSession()

      if (erroSessao || !session?.access_token) {
        throw new Error('A sessão expirou. Inicia sessão novamente.')
      }

      const resposta = await fetch(
        `${API_URL}/api/documentos/${documentoId}`,
        {
          headers: {
            Authorization: `Bearer ${session.access_token}`,
          },
        },
      )

      const resultado = await resposta.json()

      if (!resposta.ok || !resultado.sucesso) {
        throw new Error(
          resultado.mensagem || 'Não foi possível abrir o documento.',
        )
      }

      setDocumentoSelecionado(resultado.documento)
    } catch (error) {
      setErroDetalhes(
        error instanceof TypeError
          ? 'Não foi possível contactar a API da LEIA.'
          : error.message,
      )
    } finally {
      setACarregarDetalhes(false)
    }
  }


  useEffect(() => {
    carregarDocumentos()
  }, [carregarDocumentos])

  const documentosFiltrados = documentos.filter((documento) => {
    const nome = documento.nome_arquivo || ''
    const identificador = documento.id || ''

    const correspondePesquisa =
      nome.toLowerCase().includes(pesquisa.toLowerCase()) ||
      identificador.toLowerCase().includes(pesquisa.toLowerCase())

    const correspondeEstado =
      filtroEstado === 'todos' || documento.estado === filtroEstado

    return correspondePesquisa && correspondeEstado
  })


const totalRevisao = documentos.filter((documento) => {
  const resultado = documento.resultado_analise

  const temProblemasOCR =
    Array.isArray(resultado?.problemas_ocr) &&
    resultado.problemas_ocr.length > 0

  const temCamposPorRever =
    Array.isArray(resultado?.campos_identificados) &&
    resultado.campos_identificados.some(
      (campo) => campo.requer_revisao === true,
    )

  return (
    documento.estado === 'em_revisao' ||
    temProblemasOCR ||
    temCamposPorRever
  )
}).length

const totalAnalise = documentos.filter(
  (documento) =>
    documento.estado === 'pendente' ||
    documento.estado === 'em_processamento',
).length

const totalConcluidos = documentos.filter(
  (documento) =>
    documento.estado === 'analisado' ||
    documento.estado === 'concluido',
).length


  return (
    <main className="space-y-8 p-6 md:p-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-3">
            <Files size={28} className="text-blue-600" />
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">
              Processos documentais
            </h2>
          </div>

          <p className="mt-2 text-sm text-slate-500">
            Acompanha os documentos, os estados de análise e os processos
            que precisam de atenção.
          </p>
        </div>

        <button
          type="button"
          onClick={() => carregarDocumentos(true)}
          disabled={aCarregar || aAtualizar}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <RefreshCw
            size={16}
            className={aAtualizar ? 'animate-spin' : ''}
          />
          Atualizar
        </button>
      </div>

      {erro && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"
        >
          <CircleAlert size={19} className="mt-0.5 shrink-0" />
          <div className="flex-1">{erro}</div>
          <button
            type="button"
            onClick={() => carregarDocumentos()}
            className="font-semibold underline"
          >
            Tentar novamente
          </button>
        </div>
      )}


{aCarregarDetalhes && (
  <div className="flex items-center gap-3 rounded-xl border border-blue-100 bg-blue-50 p-4 text-sm text-blue-700">
    <LoaderCircle size={18} className="animate-spin" />
    A carregar detalhes do documento...
  </div>
)}

{erroDetalhes && (
  <div
    role="alert"
    className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"
  >
    {erroDetalhes}
  </div>
)}

{documentoSelecionado && (
  <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6">
    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
          Detalhes do processo
        </p>
        <h3 className="mt-2 break-all text-xl font-bold text-slate-900">
          {documentoSelecionado.nome_arquivo}
        </h3>
        <p className="mt-2 text-sm text-slate-500">
          Registado em {formatarData(documentoSelecionado.criado_em)}
        </p>
      </div>

      <button
        type="button"
        onClick={() => setDocumentoSelecionado(null)}
        className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
      >
        Fechar detalhes
      </button>
    </div>

    <div className="flex flex-wrap gap-2">
      <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
        Estado: {estados[documentoSelecionado.estado]?.label || documentoSelecionado.estado}
      </span>

      <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
        Autenticidade: não verificada automaticamente
      </span>
    </div>

    {documentoSelecionado.resultado_analise ? (
      <div className="space-y-5">
        <div>
          <h4 className="font-semibold text-slate-900">Resumo</h4>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">
            {documentoSelecionado.resultado_analise.resumo ||
              'Não foi gerado um resumo.'}
          </p>
        </div>

        <div>
          <h4 className="font-semibold text-slate-900">Campos identificados</h4>

          {Array.isArray(documentoSelecionado.resultado_analise.campos) &&
          documentoSelecionado.resultado_analise.campos.length > 0 ? (
            <div className="mt-3 space-y-3">
              {documentoSelecionado.resultado_analise.campos.map((campo, indice) => (
                <div
                  key={`${campo.nome || 'campo'}-${indice}`}
                  className="rounded-xl border border-slate-100 bg-slate-50 p-4"
                >
                  <div className="flex flex-col justify-between gap-2 sm:flex-row">
                    <p className="text-sm font-semibold text-slate-800">
                      {campo.nome || 'Campo sem nome'}
                    </p>
                    <span className="text-xs text-slate-500">
                      Confiança: {campo.confianca || 'Não indicada'}
                    </span>
                  </div>

                  <p className="mt-2 break-words text-sm text-slate-700">
                    {campo.valor || 'Sem valor identificado'}
                  </p>

                  {campo.evidencia && (
                    <blockquote className="mt-3 border-l-2 border-blue-300 pl-3 text-sm italic text-slate-500">
                      {campo.evidencia}
                    </blockquote>
                  )}

                  {campo.pagina_origem != null && (
                    <p className="mt-2 text-xs text-slate-400">
                      Página: {campo.pagina_origem}
                    </p>
                  )}

                  {campo.requer_revisao && (
                    <p className="mt-2 text-xs font-medium text-amber-700">
                      Requer revisão: {campo.motivo_revisao || 'Verificar este campo.'}
                    </p>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-2 text-sm text-slate-500">
              Não existem campos identificados nesta análise.
            </p>
          )}
        </div>

        <div>
          <h4 className="font-semibold text-slate-900">Alertas</h4>
          {Array.isArray(documentoSelecionado.resultado_analise.alertas) &&
          documentoSelecionado.resultado_analise.alertas.length > 0 ? (
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-amber-700">
              {documentoSelecionado.resultado_analise.alertas.map((alerta, indice) => (
                <li key={indice}>
                  {typeof alerta === 'string'
                    ? alerta
                    : alerta.mensagem || JSON.stringify(alerta)}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-slate-500">
              Não foram registados alertas gerais.
            </p>
          )}
        </div>

        
<div>
  <h4 className="font-semibold text-slate-900">
    Problemas de OCR
  </h4>

  {Array.isArray(documentoSelecionado.resultado_analise.problemas_ocr) &&
  documentoSelecionado.resultado_analise.problemas_ocr.length > 0 ? (
    <div className="mt-3 space-y-3">
      {documentoSelecionado.resultado_analise.problemas_ocr.map(
        (problema, indice) => {
          const item =
            typeof problema === 'string'
              ? { motivo: problema }
              : problema

          return (
            <article
              key={`${item.termo_observado || 'ocr'}-${indice}`}
              className="rounded-xl border border-rose-100 bg-rose-50/50 p-4"
            >
              <div className="flex flex-col justify-between gap-2 sm:flex-row">
                <p className="text-sm font-semibold text-rose-800">
                  {item.termo_observado || item.motivo || 'Problema identificado'}
                </p>

                {item.confianca && (
                  <span className="text-xs font-medium text-slate-500">
                    Confiança: {item.confianca}
                  </span>
                )}
              </div>

              {item.motivo && item.termo_observado && (
                <p className="mt-2 text-sm text-slate-600">
                  {item.motivo}
                </p>
              )}

              {item.evidencia && (
                <blockquote className="mt-3 border-l-2 border-rose-300 pl-3 text-sm italic text-slate-600">
                  {item.evidencia}
                </blockquote>
              )}

              {item.correcao_sugerida && (
                <div className="mt-3 rounded-lg border border-emerald-100 bg-white p-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                    Correcção sugerida
                  </p>
                  <p className="mt-1 text-sm font-medium text-slate-800">
                    {item.correcao_sugerida}
                  </p>
                </div>
              )}

              {item.pagina_origem != null && (
                <p className="mt-3 text-xs text-slate-500">
                  Página: {item.pagina_origem}
                </p>
              )}
            </article>
          )
        },
      )}
    </div>
  ) : (
    <p className="mt-2 text-sm text-slate-500">
      Não foram registados problemas de OCR.
    </p>
  )}
</div>

      </div>
    ) : (
      <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-800">
        Este documento ainda não tem um resultado de análise disponível.
      </p>
    )}
  </section>
)}


      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">Total de processos</p>
            <Files size={19} className="text-blue-600" />
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900">
            {documentos.length}
          </p>
          <p className="mt-1 text-xs text-slate-400">Documentos registados</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">Em análise</p>
            <Clock3 size={19} className="text-amber-600" />
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900">
            {totalAnalise}
          </p>
          <p className="mt-1 text-xs text-slate-400">Pendentes ou em processamento</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">Analisados</p>
            <CheckCircle2 size={19} className="text-emerald-600" />
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900">
            {totalConcluidos}
          </p>
          <p className="mt-1 text-xs text-slate-400">Análise executada</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">Requerem revisão</p>
            <AlertTriangle size={19} className="text-rose-600" />
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900">
            {totalRevisao}
          </p>
          <p className="mt-1 text-xs text-slate-400">Aguardam atenção</p>
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="border-b border-slate-100 p-5 md:p-6">
          <h3 className="font-bold text-slate-900">Todos os processos</h3>
          <p className="mt-1 text-sm text-slate-500">
            Pesquisa e filtragem dos documentos registados.
          </p>

          <div className="mt-5 flex flex-col gap-3 md:flex-row">
            <div className="relative flex-1">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="search"
                value={pesquisa}
                onChange={(event) => setPesquisa(event.target.value)}
                placeholder="Pesquisar por nome ou identificador..."
                className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <select
              value={filtroEstado}
              onChange={(event) => setFiltroEstado(event.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-700 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
            >
              {Object.entries(estados).map(([valor, estado]) => (
                <option key={valor} value={valor}>
                  {estado.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {aCarregar ? (
          <div className="flex items-center justify-center gap-3 px-6 py-16 text-sm text-slate-500">
            <LoaderCircle size={20} className="animate-spin" />
            A carregar processos...
          </div>
        ) : documentosFiltrados.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <FileText size={32} className="mx-auto text-slate-300" />
            <p className="mt-3 font-semibold text-slate-700">
              {documentos.length === 0
                ? 'Ainda não existem processos'
                : 'Nenhum processo encontrado'}
            </p>
            <p className="mt-1 text-sm text-slate-500">
              {documentos.length === 0
                ? 'Os documentos que carregares aparecerão aqui.'
                : 'Experimenta alterar a pesquisa ou o filtro de estado.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left">
              <thead>
                <tr className="bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  <th className="px-6 py-4">Documento</th>
                  <th className="px-4 py-4">Data de registo</th>
                  <th className="px-4 py-4">Estado</th>
                  <th className="px-4 py-4 text-right">Identificador</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {documentosFiltrados.map((documento) => {
                  const estado = estados[documento.estado] || {
                    label: documento.estado || 'Desconhecido',
                    estilo: 'bg-slate-50 text-slate-600 ring-slate-500/20',
                  }

                  const IconeEstado = obterIcone(documento.estado)

                  return (
                    <tr
                      key={documento.id}
  onClick={() => abrirDetalhes(documento.id)}
  className="cursor-pointer transition-colors hover:bg-blue-50/60"
  title="Abrir detalhes do processo"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="rounded-xl bg-blue-50 p-2.5 text-blue-600">
                            <FileText size={19} />
                          </div>
                          <div>
                            <p className="max-w-md break-all text-sm font-semibold text-slate-700">
                              {documento.nome_arquivo || 'Documento sem nome'}
                            </p>
                            <p className="mt-1 text-xs text-slate-400">
                              {documento.tipo_mime || 'Tipo não identificado'}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="whitespace-nowrap px-4 py-4 text-sm text-slate-500">
                        {formatarData(documento.criado_em)}
                      </td>

                      <td className="px-4 py-4">
                        <span
                          className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${estado.estilo || 'bg-slate-50 text-slate-600 ring-slate-500/20'}`}
                        >
                          <IconeEstado size={13} />
                          {estado.label}
                        </span>
                      </td>

                      <td className="px-4 py-4 text-right">
                        <span
                          title={documento.id}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-50 px-2.5 py-1.5 font-mono text-xs text-slate-500"
                        >
                          <Eye size={13} />
                          {documento.id?.slice(0, 8).toUpperCase() || '—'}
                        </span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="border-t border-slate-100 px-6 py-4 text-xs text-slate-400">
          {documentosFiltrados.length} de {documentos.length} processos apresentados
        </div>
      </section>
    </main>
  )
}
