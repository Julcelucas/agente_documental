
import { useEffect, useState } from 'react'
import { CalendarDays } from 'lucide-react'

import StatCard from './StatCard'
import ActivityChart from './ActivityChart'
import RecentDocuments from './RecentDocuments'
import { stats as initialStats } from '../../data/dashboardData'

const API_URL = 'http://localhost:3000'

export default function Dashboard() {
  const [stats, setStats] = useState(() =>
    initialStats.map((stat) => ({ ...stat })),
  )

  useEffect(() => {
    let ativo = true

    async function carregarEstatisticas() {
      try {
        const resposta = await fetch(`${API_URL}/api/documentos`)
        const resultado = await resposta.json()

        if (!resposta.ok || !resultado.sucesso) {
          throw new Error('Não foi possível carregar as estatísticas.')
        }

        const documentos = resultado.documentos
        const total = documentos.length
        const concluidos = documentos.filter(
          (doc) => doc.estado === 'concluido',
        ).length
        const emAnalise = documentos.filter(
          (doc) => doc.estado === 'em_processamento',
        ).length

        if (!ativo) return

        setStats((atuais) =>
          atuais.map((stat) => {
            if (stat.title === 'Documentos analisados') {
              return {
                ...stat,
                value: total.toLocaleString('pt-PT'),
                change: 'Total atual',
                description: 'documentos registados',
                trend: 'up',
              }
            }

            if (stat.title === 'Verificações concluídas') {
              return {
                ...stat,
                value: concluidos.toLocaleString('pt-PT'),
                change: 'Estado concluído',
                description: 'documentos concluídos',
                trend: 'up',
              }
            }

            if (stat.title === 'Em análise') {
              return {
                ...stat,
                value: emAnalise.toLocaleString('pt-PT'),
                change: 'Estado atual',
                description: 'documentos em processamento',
                trend: 'up',
              }
            }

            if (stat.title === 'Divergências detetadas') {
              return {
                ...stat,
                value: '—',
                change: 'Não disponível',
                description: 'verificação ainda não implementada',
                trend: 'up',
              }
            }

            return stat
          }),
        )
      } catch (error) {
        console.error('Erro ao carregar estatísticas:', error)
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
