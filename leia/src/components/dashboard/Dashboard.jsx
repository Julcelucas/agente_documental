
import { useEffect, useState } from 'react'
import {
  CalendarDays,
  FileText,
  ShieldCheck,
  Clock,
  AlertTriangle,
} from 'lucide-react'

import { supabase } from '../../lib/supabase'
import StatCard from './StatCard'
import ActivityChart from './ActivityChart'
import RecentDocuments from './RecentDocuments'

const API_URL = 'http://localhost:3000'

const initialStats = [
  {
    title: 'Documentos analisados',
    value: '—',
    change: 'A carregar',
    description: 'documentos registados',
    icon: FileText,
    color: 'blue',
    trend: 'up',
  },
  {
    title: 'Verificações concluídas',
    value: '—',
    change: 'A carregar',
    description: 'documentos concluídos',
    icon: ShieldCheck,
    color: 'green',
    trend: 'up',
  },
  {
    title: 'Em análise',
    value: '—',
    change: 'A carregar',
    description: 'documentos em processamento',
    icon: Clock,
    color: 'amber',
    trend: 'up',
  },
  {
    title: 'Divergências detetadas',
    value: '—',
    change: 'Não disponível',
    description: 'verificação ainda não implementada',
    icon: AlertTriangle,
    color: 'red',
    trend: 'up',
  },
]

export default function Dashboard() {
  const [stats, setStats] = useState(initialStats)
  const [erro, setErro] = useState(false)
  const [mensagemErro, setMensagemErro] = useState('')

  useEffect(() => {
    let ativo = true

    async function carregarEstatisticas() {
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

        const resposta = await fetch(
          `${API_URL}/api/documentos`,
          {
            method: 'GET',
            headers: {
              Authorization: `Bearer ${session.access_token}`,
            },
          },
        )

        const resultado = await resposta.json()

        if (!resposta.ok || !resultado.sucesso) {
          throw new Error(
            resultado.mensagem ||
              'Não foi possível carregar os documentos.',
          )
        }

        const documentos = resultado.documentos
        const total = documentos.length

       const concluidos = documentos.filter(
  (doc) => doc.estado === 'analisado',
).length

const emAnalise = documentos.filter(
  (doc) =>
    doc.estado === 'em_processamento' ||
    doc.estado === 'pendente',
).length

        if (!ativo) return

        setStats([
          {
            ...initialStats[0],
            value: total.toLocaleString('pt-PT'),
            change: 'Total atual',
            description: 'documentos registados',
          },
          {
            ...initialStats[1],
            value: concluidos.toLocaleString('pt-PT'),
            change: 'Estado atual',
            description: 'documentos concluídos',
          },
          {
            ...initialStats[2],
            value: emAnalise.toLocaleString('pt-PT'),
            change: 'Estado atual',
            description: 'documentos em processamento',
          },
          {
            ...initialStats[3],
            value: '—',
            change: 'Não disponível',
            description: 'verificação ainda não implementada',
          },
        ])

        setErro(false)
        setMensagemErro('')
      } catch (error) {
        console.error(
          'Erro ao carregar estatísticas:',
          error.message,
        )

        if (!ativo) return

        setStats(
          initialStats.map((stat) => ({
            ...stat,
            value: '—',
            change: 'Indisponível',
            description: 'não foi possível carregar os dados',
          })),
        )

        setMensagemErro(error.message)
        setErro(true)
      }
    }

    carregarEstatisticas()

    return () => {
      ativo = false
    }
  }, [])

  return (
    <main className="space-y-8 p-6 md:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Bem-vindo à LEIA
          </h2>

          <p className="mt-2 text-sm text-slate-500">
            Acompanhe e gira os processos de verificação documental.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-600">
          <CalendarDays size={17} className="text-slate-400" />
          Todos os documentos
        </div>
      </div>

      {erro && (
        <div
          role="alert"
          className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800"
        >
          Não foi possível obter os dados reais. {mensagemErro}
        </div>
      )}

      <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <StatCard key={stat.title} {...stat} />
        ))}
      </section>

      <ActivityChart />

      <RecentDocuments />
    </main>
  )
}
