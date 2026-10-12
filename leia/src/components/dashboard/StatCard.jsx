
import { ArrowDownRight, ArrowUpRight } from 'lucide-react'

export default function StatCard({
  title,
  value,
  change,
  description,
  icon: Icon,
  color = 'blue',
  trend = 'up',
}) {
  const colors = {
    blue: 'bg-blue-50 text-blue-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    amber: 'bg-amber-50 text-amber-600',
    violet: 'bg-violet-50 text-violet-600',
  }

  const isPositive = trend === 'up'
  const TrendIcon = isPositive ? ArrowUpRight : ArrowDownRight

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 transition-shadow hover:shadow-lg hover:shadow-slate-200/40">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <h3 className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
            {value}
          </h3>
        </div>

        <div className={`rounded-xl p-3 ${colors[color] || colors.blue}`}>
          <Icon size={21} strokeWidth={1.8} />
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2 text-xs">
        <span
          className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 font-semibold ${
            isPositive
              ? 'bg-emerald-50 text-emerald-600'
              : 'bg-rose-50 text-rose-600'
          }`}
        >
          <TrendIcon size={14} />
          {change}
        </span>

        <span className="text-slate-400">{description}</span>
      </div>
    </article>
  )
}
