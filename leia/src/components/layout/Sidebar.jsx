import {
  LayoutDashboard,
  FileSearch,
  Files,
  ChartNoAxesCombined,
  Settings,
  ShieldCheck,
  ChevronLeft,
  LogOut,
  LoaderCircle,
} from 'lucide-react'

const navigation = [
  {
    title: 'PRINCIPAL',
    items: [
      { label: 'Dashboard', icon: LayoutDashboard, active: true },
      { label: 'Analisar documento', icon: FileSearch },
      { label: 'Processos', icon: Files },
    ],
  },
  {
    title: 'GESTÃO',
    items: [
      { label: 'Relatórios', icon: ChartNoAxesCombined },
      { label: 'Configurações', icon: Settings },
    ],
  },
]

export default function Sidebar({
  paginaAtual,
  setPaginaAtual,
  onLogout,
  aTerminarSessao,
}) {
  return (
    <aside className="flex min-h-screen w-64 shrink-0 flex-col border-r border-slate-200 bg-white">
      <div className="flex h-20 items-center gap-3 border-b border-slate-100 px-6">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white shadow-lg shadow-blue-600/20">
          <ShieldCheck size={23} />
        </div>

        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            LEIA<span className="text-blue-600">.</span>
          </h1>
          <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-slate-400">
            Inteligência documental
          </p>
        </div>
      </div>

      <nav className="flex-1 space-y-8 px-4 py-7">
        {navigation.map((group) => (
          <div key={group.title}>
            <p className="mb-3 px-3 text-[10px] font-bold tracking-[0.16em] text-slate-400">
              {group.title}
            </p>

            <div className="space-y-1">
              {group.items.map(({ label, icon: Icon }) => {
                const active = paginaAtual === label

                return (
                  <button
                    key={label}
                    type="button"
                    onClick={() => setPaginaAtual(label)}
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-medium transition-colors ${
                      active
                        ? 'bg-blue-50 text-blue-700'
                        : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    <Icon size={19} strokeWidth={1.8} />
                    <span>{label}</span>

                    {active && (
                      <span className="ml-auto h-2 w-2 rounded-full bg-blue-600" />
                    )}
                  </button>
                )
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="space-y-3 border-t border-slate-100 p-4">
        <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-700">
            JL
          </div>

          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-slate-800">
              Administrador
            </p>
            <p className="text-xs text-slate-400">Painel de gestão</p>
          </div>

          <ChevronLeft size={16} className="rotate-180 text-slate-400" />
        </div>

        <button
          type="button"
          onClick={onLogout}
          disabled={aTerminarSessao}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-red-600 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {aTerminarSessao ? (
            <LoaderCircle size={19} className="animate-spin" />
          ) : (
            <LogOut size={19} strokeWidth={1.8} />
          )}

          <span>
            {aTerminarSessao
              ? 'A terminar sessão...'
              : 'Terminar sessão'}
          </span>
        </button>
      </div>
    </aside>
  )
}
