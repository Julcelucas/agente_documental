
import { useEffect, useRef, useState } from 'react'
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
  UserRound,
  ChevronDown,
  X,
} from 'lucide-react'

const navigation = [
  {
    title: 'PRINCIPAL',
    items: [
      { label: 'Dashboard', icon: LayoutDashboard },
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
  const [mostrarConta, setMostrarConta] = useState(false)
  const contaRef = useRef(null)

  useEffect(() => {
    function fecharAoClicarFora(event) {
      if (!contaRef.current?.contains(event.target)) {
        setMostrarConta(false)
      }
    }

    function fecharComEscape(event) {
      if (event.key === 'Escape') {
        setMostrarConta(false)
      }
    }

    document.addEventListener('mousedown', fecharAoClicarFora)
    document.addEventListener('keydown', fecharComEscape)

    return () => {
      document.removeEventListener('mousedown', fecharAoClicarFora)
      document.removeEventListener('keydown', fecharComEscape)
    }
  }, [])

  function navegarPara(pagina) {
    setPaginaAtual(pagina)
    setMostrarConta(false)
  }

  return (
    <aside className="flex min-h-screen w-64 shrink-0 flex-col border-r border-slate-200 bg-white">
      {/* Identidade da aplicação */}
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

      {/* Navegação */}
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
                    onClick={() => navegarPara(label)}
                    aria-current={active ? 'page' : undefined}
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

      {/* Conta do utilizador */}
      <div className="space-y-3 border-t border-slate-100 p-4">
        <div className="relative" ref={contaRef}>
          <button
            type="button"
            onClick={() => setMostrarConta(!mostrarConta)}
            aria-expanded={mostrarConta}
            aria-label="Abrir opções da conta"
            className={`flex w-full items-center gap-3 rounded-xl p-3 text-left transition-colors ${
              mostrarConta
                ? 'bg-blue-50'
                : 'bg-slate-50 hover:bg-slate-100'
            }`}
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-700">
              JL
            </div>

            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-slate-800">
                Julce Lucas
              </p>
              <p className="truncate text-xs text-slate-400">
                Conta da LEIA
              </p>
            </div>

            <ChevronDown
              size={16}
              className={`shrink-0 text-slate-400 transition-transform ${
                mostrarConta ? 'rotate-180' : ''
              }`}
            />
          </button>

          {mostrarConta && (
            <div className="absolute bottom-full left-0 right-0 z-40 mb-2 overflow-hidden rounded-xl border border-slate-200 bg-white p-2 shadow-xl">
              <div className="border-b border-slate-100 px-3 py-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Conta e sessão
                </p>
                <p className="mt-1 text-sm font-medium text-slate-800">
                  Utilizador autenticado
                </p>
                <p className="mt-1 text-xs leading-5 text-slate-500">
                  As opções disponíveis dependem das funcionalidades
                  configuradas na aplicação.
                </p>
              </div>

              <button
                type="button"
                onClick={() => navegarPara('Dashboard')}
                className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-slate-700 hover:bg-slate-50"
              >
                <UserRound size={17} className="text-slate-400" />
                Visão geral
              </button>

              <button
                type="button"
                onClick={() => navegarPara('Configurações')}
                className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-slate-700 hover:bg-slate-50"
              >
                <Settings size={17} className="text-slate-400" />
                Configurações
              </button>

              <button
                type="button"
                onClick={() => setMostrarConta(false)}
                aria-label="Fechar menu da conta"
                className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-slate-500 hover:bg-slate-50"
              >
                <X size={17} />
                Fechar menu
              </button>
            </div>
          )}
        </div>

        {/* Terminar sessão */}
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
