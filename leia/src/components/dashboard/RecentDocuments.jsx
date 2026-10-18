
import { useEffect, useState } from 'react'
import {
  ArrowUpRight,
  FileText,
  MoreHorizontal,
  LoaderCircle,
  CircleAlert,
} from 'lucide-react'

import { supabase } from '../../lib/supabase'

const API_URL = 'http://localhost:3000'


const statusStyles = {
  analisado: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  concluido: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  pendente: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  em_processamento: 'bg-blue-50 text-blue-700 ring-blue-600/20',
  em_revisao: 'bg-rose-50 text-rose-700 ring-rose-600/20',
  erro: 'bg-red-50 text-red-700 ring-red-600/20',
}

const statusLabels = {
  analisado: 'Analisado',
  concluido: 'Concluído',
  pendente: 'Pendente',
  em_processamento: 'Em análise',
  em_revisao: 'Requer revisão',
  erro: 'Erro',
}


function formatarData(data) {
  if (!data) return '—'

  return new Intl.DateTimeFormat('pt-PT', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(data))
}

export default function RecentDocuments() {
  const [documents, setDocuments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let ativo = true

    async function carregarDocumentos() {
      try {
        const {
          data: { session },
          error: erroSessao,
        } = await supabase.auth.getSession()

        if (erroSessao) {
          throw new Error('Não foi possível verificar a sessão.')
        }

        if (!session?.access_token) {
          throw new Error(
            'Sessão não encontrada. Inicia sessão novamente.',
          )
        }

        const response = await fetch(`${API_URL}/api/documentos`, {
          headers: {
            Authorization: `Bearer ${session.access_token}`,
          },
        })

        const result = await response.json()

        if (!response.ok || !result.sucesso) {
          throw new Error(
            result.mensagem ||
              'Não foi possível carregar os documentos.',
          )
        }

        if (ativo) {
          setDocuments(result.documentos.slice(0, 4))
          setError('')
        }
      } catch (err) {
        if (ativo) {
          setError(
            err instanceof TypeError
              ? 'Não foi possível contactar a API da LEIA.'
              : err.message,
          )
        }
      } finally {
        if (ativo) setLoading(false)
      }
    }

    carregarDocumentos()

    return () => {
      ativo = false
    }
  }, [])

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <div className="flex items-center justify-between gap-4 border-b border-slate-100 px-6 py-5">
        <div>
          <h3 className="font-bold text-slate-900">
            Documentos recentes
          </h3>
          <p className="mt-1 text-sm text-slate-400">
            Acompanhamento dos últimos processos
          </p>
        </div>

        <button
          type="button"
          onClick={() => window.location.reload()}
          className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-blue-600 transition-colors hover:bg-blue-50"
        >
          Atualizar
          <ArrowUpRight size={16} />
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center gap-2 px-6 py-10 text-sm text-slate-500">
          <LoaderCircle size={18} className="animate-spin" />
          A carregar documentos...
        </div>
      ) : error ? (
        <div className="flex items-center gap-3 px-6 py-8 text-sm text-rose-600">
          <CircleAlert size={20} />
          {error}
        </div>
      ) : documents.length === 0 ? (
        <div className="px-6 py-10 text-center text-sm text-slate-500">
          Ainda não existem documentos registados.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[650px] text-left">
            <thead>
              <tr className="bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <th className="px-6 py-4">Documento</th>
                <th className="px-4 py-4">Responsável</th>
                <th className="px-4 py-4">Data</th>
                <th className="px-4 py-4">Estado</th>
                <th className="px-4 py-4 text-right">Ação</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {documents.map((document) => {
                const estado = document.estado
                const estilo =
                  statusStyles[estado] ||
                  'bg-slate-50 text-slate-600 ring-slate-500/20'

                return (
                  <tr
                    key={document.id}
                    className="transition-colors hover:bg-slate-50/70"
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="rounded-xl bg-blue-50 p-2.5 text-blue-600">
                          <FileText size={19} />
                        </div>

                        <div>
                          <p className="break-all text-sm font-semibold text-slate-700">
                            {document.nome_arquivo}
                          </p>
                          <p className="mt-1 text-xs text-slate-400">
                            {document.id.slice(0, 8).toUpperCase()}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-4 text-sm text-slate-500">
                      —
                    </td>

                    <td className="whitespace-nowrap px-4 py-4 text-sm text-slate-500">
                      {formatarData(document.criado_em)}
                    </td>

                    <td className="px-4 py-4">
                      <span
                        className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${estilo}`}
                      >
                        {statusLabels[estado] || estado}
                      </span>
                    </td>

                    <td className="px-4 py-4 text-right">
                      <button
                        type="button"
                        aria-label={`Mais opções para ${document.nome_arquivo}`}
                        title="Opções ainda não disponíveis"
                        disabled
                        className="rounded-lg p-2 text-slate-300"
                      >
                        <MoreHorizontal size={18} />
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      <div className="border-t border-slate-100 px-6 py-4 text-xs text-slate-400">
        {loading
          ? 'A consultar a base de dados...'
          : `${documents.length} documentos reais apresentados`}
      </div>
    </section>
  )
}
