import { CalendarDays } from 'lucide-react'

import StatCard from './StatCard'
import ActivityChart from './ActivityChart'
import RecentDocuments from './RecentDocuments'
import { stats } from '../../data/dashboardData'

export default function Dashboard() {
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
          Últimos 7 dias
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
