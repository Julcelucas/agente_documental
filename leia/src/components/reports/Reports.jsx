
import { useEffect, useMemo, useState } from 'react'
import {
  Files,
  CheckCircle2,
  Clock3,
  AlertTriangle,
  FileSearch,
  RefreshCw,
  CircleAlert,
} from 'lucide-react'
import { supabase } from '../../lib/supabase'

const API_URL = 'http://localhost:3000'

function obterProblemasOCR(documento) {
  const problemas = documento.resultado_analise?.problemas_ocr
  return Array.isArray(problemas) ? problemas.length : 0
}

function formatarData(data) {
  if (!data) return '—'

  return new Intl.DateTimeFormat('pt-PT', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(data))
}

function obterEstado(documento) {
  const estados = {
    analisado: 'Analisado',
    concluido: 'Concluído',
    pendente: 'Pendente',
    em_processamento: 'Em análise',
    em_revisao: 'Requer revisão',
    erro: 'Erro',
  }

  return estados[documento.estado] || documento.estado || 'Desconhecido'
}

function CartaoIndicador({ titulo, valor, descricao, Icone, cor }) {
  const cores = {
    azul: 'bg-blue-50 text-blue-600',
    verde: 'bg-emerald-50 text-emerald-600',
    amarelo: 'bg-amber-50 text-amber-600',
    vermelho: 'bg-rose-50 text-rose-600',
  }

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-slate-500">{titulo}</p>
        <div className={`rounded-xl p-2 ${cores[cor] || cores.azul}`}>
          <Icone size={19} />
        </div>
      </div>

      <p className="mt-4 text-3xl font-bold text-slate-900">{valor}</p>
      <p className="mt-1 text-xs text-slate-400">{descricao}</p>
    </article>
  )
}

export default function Reports() {
  const [documentos, setDocumentos] = useState([])
  const [aCarregar, setACarregar] = useState(true)
  const [erro, setErro] = useState('')
  const [atualizacao, setAtualizacao] = useState(0)

  useEffect(() => {
    let ativo = true

    async function carregarRelatorios() {
      setACarregar(true)
      setErro('')

      try {
        const { data: { session }, error: erroSessao } =
          await supabase.auth.getSession()

        if (erroSessao) throw erroSessao

        if (!session?.access_token) {
          throw new Error('Inicia sessão para consultar os relatórios.')
        }

        const resposta = await fetch(`${API_URL}/api/documentos`, {
          headers: {
            Authorization: `Bearer ${session.access_token}`,
          },
        })

        const resultado = await resposta.json()

        if (!resposta.ok || !resultado.sucesso) {
          throw new Error(
            resultado.mensagem || 'Não foi possível carregar os relatórios.',
          )
        }

        if (ativo) setDocumentos(resultado.documentos || [])
      } catch (err) {
        if (ativo) {
          setErro(
            err instanceof TypeError
              ? 'Não foi possível contactar a API da LEIA.'
              : err.message || 'Ocorreu um erro ao carregar os relatórios.',
          )
        }
      } finally {
        if (ativo) setACarregar(false)
      }
    }

    carregarRelatorios()

    return () => {
      ativo = false
    }
  }, [atualizacao])

  const estatisticas = useMemo(() => {
    const analisados = documentos.filter(
      (doc) => ['analisado', 'concluido'].includes(doc.estado),
    ).length

    const pendentes = documentos.filter(
      (doc) => ['pendente', 'em_processamento'].includes(doc.estado),
    ).length

    const revisao = documentos.filter((doc) => {
      const resultado = doc.resultado_analise
      const campos = resultado?.campos_identificados

      return (
        doc.estado === 'em_revisao' ||
        obterProblemasOCR(doc) > 0 ||
        (Array.isArray(campos) &&
          campos.some((campo) => campo.requer_revisao === true))
      )
    }).length

    const problemasOCR = documentos.reduce(
      (total, doc) => total + obterProblemasOCR(doc),
      0,
    )

    return {
      total: documentos.length,
      analisados,
      pendentes,
      revisao,
      problemasOCR,
    }
  }, [documentos])

  const distribuicao = [
    {
      nome: 'Analisados',
      quantidade: estatisticas.analisados,
      cor: 'bg-emerald-500',
    },
    {
      nome: 'Pendentes ou em análise',
      quantidade: estatisticas.pendentes,
      cor: 'bg-amber-500',
    },
    {
      nome: 'Requerem revisão',
      quantidade: estatisticas.revisao,
      cor: 'bg-rose-500',
    },
  ]

  return (
    <main className="p-6 md:p-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-3">
            <FileSearch size={28} className="text-blue-600" />
            <h2 className="text-2xl font-bold text-slate-900">Relatórios</h2>
          </div>

          <p className="mt-2 text-sm text-slate-500">
            Indicadores e resultados dos processos documentais registados.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setAtualizacao((valor) => valor + 1)}
          disabled={aCarregar}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw size={16} className={aCarregar ? 'animate-spin' : ''} />
          Atualizar
        </button>
      </div>

      {erro && (
        <div className="mt-6 flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          <CircleAlert size={19} className="mt-0.5 shrink-0" />
          {erro}
        </div>
      )}

      <section className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <CartaoIndicador
          titulo="Total de documentos"
          valor={aCarregar ? '—' : estatisticas.total}
          descricao="Documentos registados"
          Icone={Files}
          cor="azul"
        />

        <CartaoIndicador
          titulo="Análises concluídas"
          valor={aCarregar ? '—' : estatisticas.analisados}
          descricao="Documentos analisados"
          Icone={CheckCircle2}
          cor="verde"
        />

        <CartaoIndicador
          titulo="Pendentes ou em análise"
          valor={aCarregar ? '—' : estatisticas.pendentes}
          descricao="Aguardam processamento"
          Icone={Clock3}
          cor="amarelo"
        />

        <CartaoIndicador
          titulo="Requerem revisão"
          valor={aCarregar ? '—' : estatisticas.revisao}
          descricao={`${estatisticas.problemasOCR} problemas de OCR registados`}
          Icone={AlertTriangle}
          cor="vermelho"
        />
      </section>

      <section className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-2">
        <article className="rounded-2xl border border-slate-200 bg-white p-6">
          <h3 className="font-bold text-slate-900">Estado dos documentos</h3>
          <p className="mt-1 text-sm text-slate-500">
            Distribuição dos processos registados.
          </p>

          {aCarregar ? (
            <p className="mt-6 text-sm text-slate-400">A carregar dados...</p>
          ) : estatisticas.total === 0 ? (
            <p className="mt-6 text-sm text-slate-500">
              Ainda não existem documentos para apresentar.
            </p>
          ) : (
            <div className="mt-6 space-y-5">
              {distribuicao.map((item) => {
                const percentagem = Math.round(
                  (item.quantidade / estatisticas.total) * 100,
                )

                return (
                  <div key={item.nome}>
                    <div className="mb-2 flex items-center justify-between gap-3 text-sm">
                      <span className="text-slate-600">{item.nome}</span>
                      <span className="font-semibold text-slate-900">
                        {item.quantidade} ({percentagem}%)
                      </span>
                    </div>

                    <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full transition-all ${item.cor}`}
                        style={{ width: `${percentagem}%` }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </article>

        <article className="rounded-2xl border border-slate-200 bg-white p-6">
          <h3 className="font-bold text-slate-900">Qualidade da análise</h3>
          <p className="mt-1 text-sm text-slate-500">
            Problemas de OCR registados nas análises disponíveis.
          </p>

          <div className="mt-6 rounded-xl bg-slate-50 p-5">
            <p className="text-sm text-slate-500">Problemas de OCR detectados</p>
            <p className="mt-2 text-3xl font-bold text-slate-900">
              {aCarregar ? '—' : estatisticas.problemasOCR}
            </p>
            <p className="mt-2 text-xs leading-5 text-slate-500">
              Estes valores representam ocorrências sinalizadas pela análise
              automática, não erros confirmados nem uma avaliação completa da
              autenticidade documental.
            </p>
          </div>
        </article>
      </section>

      <section className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="border-b border-slate-100 px-6 py-5">
          <h3 className="font-bold text-slate-900">Documentos do relatório</h3>
          <p className="mt-1 text-sm text-slate-500">
            Lista dos documentos associados à tua conta.
          </p>
        </div>

        {aCarregar ? (
          <p className="px-6 py-10 text-center text-sm text-slate-500">
            A carregar documentos...
          </p>
        ) : documentos.length === 0 ? (
          <p className="px-6 py-10 text-center text-sm text-slate-500">
            Não existem documentos para incluir no relatório.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-left">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-400">
                <tr>
                  <th className="px-6 py-4">Documento</th>
                  <th className="px-4 py-4">Data de registo</th>
                  <th className="px-4 py-4">Estado</th>
                  <th className="px-4 py-4 text-right">Problemas OCR</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {documentos.map((documento) => (
                  <tr key={documento.id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-4">
                      <p className="break-all text-sm font-semibold text-slate-700">
                        {documento.nome_arquivo}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        {documento.id.slice(0, 8).toUpperCase()}
                      </p>
                    </td>

                    <td className="whitespace-nowrap px-4 py-4 text-sm text-slate-500">
                      {formatarData(documento.criado_em)}
                    </td>

                    <td className="px-4 py-4 text-sm text-slate-600">
                      {obterEstado(documento)}
                    </td>

                    <td className="px-4 py-4 text-right text-sm font-semibold text-slate-700">
                      {obterProblemasOCR(documento)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <p className="mt-4 text-xs text-slate-400">
        Os indicadores são calculados a partir dos documentos que a API devolve
        para a tua conta. A revisão humana e a verificação externa de
        autenticidade não são substituídas por estes relatórios.
      </p>
    </main>
  )
}
