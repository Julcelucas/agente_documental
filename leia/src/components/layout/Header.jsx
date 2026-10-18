
import { useEffect, useRef, useState } from 'react'
import {
  Search,
  Bell,
  Plus,
  ChevronDown,
  Command,
  LayoutDashboard,
  Files,
  FileSearch,
  Settings,
  FileBarChart,
  UserRound,
  LogOut,
  X,
} from 'lucide-react'

import { supabase } from '../../lib/supabase'

const pageInfo = {
  Dashboard: {
    title: 'Visão geral',
    section: 'Dashboard',
    icon: LayoutDashboard,
  },
  'Analisar documento': {
    title: 'Analisar documento',
    section: 'Análise documental',
    icon: FileSearch,
  },
  Processos: {
    title: 'Processos documentais',
    section: 'Gestão de processos',
    icon: Files,
  },
  Relatórios: {
    title: 'Relatórios',
    section: 'Análise de resultados',
    icon: FileBarChart,
  },
  Configurações: {
    title: 'Configurações',
    section: 'Preferências do sistema',
    icon: Settings,
  },
}

export default function Header({ paginaAtual, setPaginaAtual }) {
  const [pesquisa, setPesquisa] = useState('')
  const [mostrarResultados, setMostrarResultados] = useState(false)
  const [mostrarNotificacoes, setMostrarNotificacoes] = useState(false)
  const [mostrarPerfil, setMostrarPerfil] = useState(false)
  const [aTerminarSessao, setATerminarSessao] = useState(false)
  const [erroSessao, setErroSessao] = useState('')

  const pesquisaRef = useRef(null)
  const resultadosRef = useRef(null)
  const notificacoesRef = useRef(null)
  const perfilRef = useRef(null)

  const currentPage = pageInfo[paginaAtual] || pageInfo.Dashboard

  const paginasFiltradas = Object.entries(pageInfo).filter(
    ([nome, info]) => {
      const termo = pesquisa.trim().toLowerCase()

      return (
        termo &&
        `${nome} ${info.title} ${info.section}`
          .toLowerCase()
          .includes(termo)
      )
    },
  )

  function navegarPara(pagina) {
    setPaginaAtual(pagina)
    setPesquisa('')
    setMostrarResultados(false)
    setMostrarNotificacoes(false)
    setMostrarPerfil(false)
    setErroSessao('')
  }

  useEffect(() => {
    function tratarCliqueFora(event) {
      if (!resultadosRef.current?.contains(event.target) &&
          !pesquisaRef.current?.contains(event.target)) {
        setMostrarResultados(false)
      }

      if (!notificacoesRef.current?.contains(event.target)) {
        setMostrarNotificacoes(false)
      }

      if (!perfilRef.current?.contains(event.target)) {
        setMostrarPerfil(false)
      }
    }

    function tratarAtalhos(event) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        pesquisaRef.current?.focus()
        setMostrarResultados(true)
        setMostrarNotificacoes(false)
        setMostrarPerfil(false)
      }

      if (event.key === 'Escape') {
        setMostrarResultados(false)
        setMostrarNotificacoes(false)
        setMostrarPerfil(false)
      }
    }

    document.addEventListener('mousedown', tratarCliqueFora)
    document.addEventListener('keydown', tratarAtalhos)

    return () => {
      document.removeEventListener('mousedown', tratarCliqueFora)
      document.removeEventListener('keydown', tratarAtalhos)
    }
  }, [])

  async function terminarSessao() {
    setATerminarSessao(true)
    setErroSessao('')

    const { error } = await supabase.auth.signOut()

    if (error) {
      setErroSessao('Não foi possível terminar a sessão. Tenta novamente.')
      setATerminarSessao(false)
      return
    }

    setATerminarSessao(false)
    setMostrarPerfil(false)
  }

  return (
    <header className="relative z-30 flex min-h-20 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-8">
      <div className="min-w-0">
        <div className="mb-1 flex items-center gap-2 text-xs text-slate-400">
          <span>LEIA</span>
          <span>/</span>
          <span className="truncate font-medium text-blue-600">
            {currentPage.section}
          </span>
        </div>

        <h2 className="truncate text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
          {currentPage.title}
        </h2>
      </div>

      <div className="flex shrink-0 items-center gap-2 sm:gap-4">
        {/* Pesquisa */}
        <div className="relative hidden md:block" ref={resultadosRef}>
          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 focus-within:border-blue-400 focus-within:ring-2 focus-within:ring-blue-100">
            <Search size={17} className="shrink-0 text-slate-400" />

            <input
              ref={pesquisaRef}
              type="search"
              value={pesquisa}
              onChange={(event) => {
                setPesquisa(event.target.value)
                setMostrarResultados(true)
              }}
              onFocus={() => {
                setMostrarResultados(true)
                setMostrarNotificacoes(false)
                setMostrarPerfil(false)
              }}
              placeholder="Pesquisar páginas..."
              aria-label="Pesquisar páginas da LEIA"
              aria-expanded={mostrarResultados}
              className="w-36 bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400"
            />

            {pesquisa ? (
              <button
                type="button"
                onClick={() => {
                  setPesquisa('')
                  setMostrarResultados(true)
                  pesquisaRef.current?.focus()
                }}
                aria-label="Limpar pesquisa"
                className="text-slate-400 hover:text-slate-700"
              >
                <X size={15} />
              </button>
            ) : (
              <span className="flex items-center gap-1 rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] text-slate-400">
                <Command size={10} /> K
              </span>
            )}
          </div>

          {mostrarResultados && (
            <div className="absolute right-0 top-full mt-2 w-72 overflow-hidden rounded-xl border border-slate-200 bg-white p-2 shadow-xl">
              <p className="px-3 py-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
                {pesquisa.trim() ? 'Resultados' : 'Navegação rápida'}
              </p>

              {(pesquisa.trim()
                ? paginasFiltradas.map(([nome, info]) => [nome, info])
                : Object.entries(pageInfo)
              ).length > 0 ? (
                (pesquisa.trim()
                  ? paginasFiltradas
                  : Object.entries(pageInfo)
                ).map(([nome, info]) => {
                  const Icon = info.icon

                  return (
                    <button
                      key={nome}
                      type="button"
                      onClick={() => navegarPara(nome)}
                      className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors hover:bg-blue-50 ${
                        paginaAtual === nome
                          ? 'bg-blue-50 text-blue-700'
                          : 'text-slate-700'
                      }`}
                    >
                      <Icon size={17} className="shrink-0" />
                      <span className="min-w-0">
                        <span className="block text-sm font-medium">
                          {info.title}
                        </span>
                        <span className="block text-xs text-slate-400">
                          {info.section}
                        </span>
                      </span>
                    </button>
                  )
                })
              ) : (
                <p className="px-3 py-4 text-sm text-slate-500">
                  Nenhuma página encontrada para “{pesquisa}”.
                </p>
              )}
            </div>
          )}
        </div>

        {/* Notificações */}
        <div className="relative" ref={notificacoesRef}>
          <button
            type="button"
            aria-label="Notificações"
            aria-expanded={mostrarNotificacoes}
            onClick={() => {
              setMostrarNotificacoes(!mostrarNotificacoes)
              setMostrarPerfil(false)
              setMostrarResultados(false)
            }}
            className={`relative rounded-xl border p-2.5 transition-colors ${
              mostrarNotificacoes
                ? 'border-blue-200 bg-blue-50 text-blue-600'
                : 'border-slate-200 text-slate-500 hover:bg-slate-50'
            }`}
          >
            <Bell size={19} />
          </button>

          {mostrarNotificacoes && (
            <div className="absolute right-0 top-full mt-2 w-72 rounded-xl border border-slate-200 bg-white p-4 shadow-xl sm:w-80">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="font-semibold text-slate-900">
                  Notificações
                </h3>
                <Bell size={17} className="text-slate-400" />
              </div>

              <div className="rounded-lg bg-slate-50 px-4 py-5 text-center">
                <Bell size={23} className="mx-auto mb-2 text-slate-400" />
                <p className="text-sm font-medium text-slate-700">
                  Notificações ainda não disponíveis
                </p>
                <p className="mt-1 text-xs leading-5 text-slate-500">
                  Esta área será ligada aos estados reais dos documentos para
                  apresentar análises concluídas, falhas e casos que precisam
                  de revisão.
                </p>
              </div>

              <button
                type="button"
                onClick={() => navegarPara('Processos')}
                className="mt-3 w-full rounded-lg px-3 py-2 text-sm font-semibold text-blue-600 transition-colors hover:bg-blue-50"
              >
                Consultar processos
              </button>
            </div>
          )}
        </div>

        {/* Acesso à análise */}
        <button
          type="button"
          onClick={() => navegarPara('Analisar documento')}
          className="hidden items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition-colors hover:bg-blue-700 sm:flex"
        >
          <Plus size={17} />
          Analisar documento
        </button>

        {/* Perfil e sessão */}
        <div className="relative" ref={perfilRef}>
          <button
            type="button"
            aria-label="Abrir opções do perfil"
            aria-expanded={mostrarPerfil}
            onClick={() => {
              setMostrarPerfil(!mostrarPerfil)
              setMostrarNotificacoes(false)
              setMostrarResultados(false)
            }}
            className="flex items-center gap-2 border-l border-slate-200 pl-3 sm:pl-4"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-50 text-sm font-bold text-blue-700">
              JL
            </div>
            <ChevronDown
              size={15}
              className={`text-slate-400 transition-transform ${
                mostrarPerfil ? 'rotate-180' : ''
              }`}
            />
          </button>

          {mostrarPerfil && (
            <div className="absolute right-0 top-full mt-2 w-64 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
              <div className="border-b border-slate-100 px-4 py-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-50 font-bold text-blue-700">
                    JL
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900">
                      Julce Lucas
                    </p>
                    <p className="text-xs text-slate-500">
                      Conta autenticada
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-2">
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
                  onClick={terminarSessao}
                  disabled={aTerminarSessao}
                  className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50 disabled:cursor-wait disabled:opacity-60"
                >
                  <LogOut size={17} />
                  {aTerminarSessao
                    ? 'A terminar sessão...'
                    : 'Terminar sessão'}
                </button>

                {erroSessao && (
                  <p role="alert" className="px-3 py-2 text-xs text-red-600">
                    {erroSessao}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
