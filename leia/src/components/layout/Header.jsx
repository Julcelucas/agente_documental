
import {
  Search,
  Bell,
  Plus,
  ChevronDown,
  Command,
} from 'lucide-react'

const pageInfo = {
  Dashboard: {
    title: 'Visão geral',
    section: 'Dashboard',
  },
  'Analisar documento': {
    title: 'Analisar documento',
    section: 'Análise documental',
  },
  Processos: {
    title: 'Processos documentais',
    section: 'Gestão de processos',
  },
  Relatórios: {
    title: 'Relatórios',
    section: 'Análise de resultados',
  },
  Configurações: {
    title: 'Configurações',
    section: 'Preferências do sistema',
  },
}

export default function Header({ paginaAtual, setPaginaAtual }) {
  const currentPage = pageInfo[paginaAtual] || pageInfo.Dashboard

  return (
    <header className="flex min-h-20 items-center justify-between gap-6 border-b border-slate-200 bg-white px-8">
      <div>
        <div className="mb-1 flex items-center gap-2 text-xs text-slate-400">
          <span>LEIA</span>
          <span>/</span>
          <span className="font-medium text-blue-600">
            {currentPage.section}
          </span>
        </div>

        <h2 className="text-xl font-bold tracking-tight text-slate-900">
          {currentPage.title}
        </h2>
      </div>

      <div className="flex items-center gap-4">
        <div className="hidden items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 md:flex">
          <Search size={17} className="text-slate-400" />

          <input
            type="search"
            placeholder="Pesquisar..."
            aria-label="Pesquisar"
            className="w-36 bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400"
          />

          <span className="flex items-center gap-1 rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] text-slate-400">
            <Command size={10} /> K
          </span>
        </div>

        <button
          type="button"
          aria-label="Notificações"
          className="relative rounded-xl border border-slate-200 p-2.5 text-slate-500 transition-colors hover:bg-slate-50"
        >
          <Bell size={19} />
          <span className="absolute right-2 top-2 h-2 w-2 rounded-full border-2 border-white bg-blue-600" />
        </button>

        <button
          type="button"
          onClick={() => setPaginaAtual('Analisar documento')}
          className="hidden items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition-colors hover:bg-blue-700 sm:flex"
        >
          <Plus size={17} />
          Analisar documento
        </button>

        <button
          type="button"
          aria-label="Abrir opções do perfil"
          className="flex items-center gap-2 border-l border-slate-200 pl-4"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-sm font-bold text-slate-700">
            JL
          </div>
          <ChevronDown size={15} className="text-slate-400" />
        </button>
      </div>
    </header>
  )
}
