
import { documents } from '../../data/dashboardData'
import { ArrowUpRight, FileText, MoreHorizontal } from 'lucide-react'

const statusStyles = {
  success: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  pending: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  review: 'bg-rose-50 text-rose-700 ring-rose-600/20',
}

export default function RecentDocuments() {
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
          className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-blue-600 transition-colors hover:bg-blue-50"
        >
          Ver todos
          <ArrowUpRight size={16} />
        </button>
      </div>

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
            {documents.map((document) => (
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
                      <p className="text-sm font-semibold text-slate-700">
                        {document.name}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        {document.id}
                      </p>
                    </div>
                  </div>
                </td>

                <td className="px-4 py-4 text-sm text-slate-600">
                  {document.owner}
                </td>

                <td className="whitespace-nowrap px-4 py-4 text-sm text-slate-500">
                  {document.date}
                </td>

                <td className="px-4 py-4">
                  <span
                    className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${statusStyles[document.type]}`}
                  >
                    {document.status}
                  </span>
                </td>

                <td className="px-4 py-4 text-right">
                  <button
                    type="button"
                    aria-label={`Mais opções para ${document.id}`}
                    className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                  >
                    <MoreHorizontal size={18} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="border-t border-slate-100 px-6 py-4 text-xs text-slate-400">
        A apresentar 4 documentos demonstrativos
      </div>
    </section>
  )
}
