import { useEffect, useState } from 'react'
import { Files, FileSearch } from 'lucide-react'

import { supabase } from './lib/supabase'
import Login from './pages/Login'
import Sidebar from './components/layout/Sidebar'
import Header from './components/layout/Header'
import Dashboard from './components/dashboard/Dashboard'
import DocumentUpload from './components/documents/DocumentUpload'

export default function App() {
  const [paginaAtual, setPaginaAtual] = useState('Dashboard')
  const [session, setSession] = useState(null)
  const [aVerificarSessao, setAVerificarSessao] = useState(true)
  const [aTerminarSessao, setATerminarSessao] = useState(false)

  useEffect(() => {
    let ativo = true

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, novaSessao) => {
      if (ativo) {
        setSession(novaSessao)
        setAVerificarSessao(false)
      }
    })

    async function verificarSessao() {
      const { data, error } = await supabase.auth.getSession()

      if (!ativo) return

      if (error) {
        console.error('Erro ao verificar sessão:', error.message)
        setSession(null)
      } else {
        setSession(data.session)
      }

      setAVerificarSessao(false)
    }

    verificarSessao()

    return () => {
      ativo = false
      subscription.unsubscribe()
    }
  }, [])

  async function terminarSessao() {
    setATerminarSessao(true)

    try {
      const { error } = await supabase.auth.signOut()

      if (error) {
        console.error('Erro ao terminar sessão:', error.message)
        window.alert(
          'Não foi possível terminar a sessão. Tente novamente.'
        )
      }
    } catch {
      window.alert('Ocorreu um erro ao terminar a sessão.')
    } finally {
      setATerminarSessao(false)
    }
  }

  if (aVerificarSessao) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <p className="text-sm text-slate-500">
          A verificar acesso à LEIA...
        </p>
      </div>
    )
  }

  if (!session) {
    return <Login onLoginSuccess={setSession} />
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="flex min-h-screen">
        <Sidebar
          paginaAtual={paginaAtual}
          setPaginaAtual={setPaginaAtual}
          onLogout={terminarSessao}
          aTerminarSessao={aTerminarSessao}
        />

        <div className="min-w-0 flex-1">
          <Header
            paginaAtual={paginaAtual}
            setPaginaAtual={setPaginaAtual}
          />

          {paginaAtual === 'Dashboard' && <Dashboard />}

          {paginaAtual === 'Analisar documento' && (
            <main className="p-6 md:p-8">
              <div className="flex items-center gap-3">
                <FileSearch size={28} className="text-blue-600" />
                <h2 className="text-2xl font-bold text-slate-900">
                  Analisar documento
                </h2>
              </div>

              <p className="mt-2 text-sm text-slate-500">
                Carregue um documento para preparar a sua verificação.
              </p>

              <DocumentUpload />
            </main>
          )}

          {paginaAtual === 'Processos' && (
            <main className="p-6 md:p-8">
              <div className="flex items-center gap-3">
                <Files size={28} className="text-blue-600" />
                <h2 className="text-2xl font-bold text-slate-900">
                  Processos documentais
                </h2>
              </div>

              <p className="mt-2 text-sm text-slate-500">
                Consulte e acompanhe os processos de verificação documental.
              </p>

              <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6">
                <h3 className="font-semibold text-slate-800">
                  Gestão de processos
                </h3>

                <p className="mt-2 text-sm text-slate-500">
                  Esta área permitirá acompanhar documentos pendentes,
                  concluídos e que necessitam de revisão.
                </p>
              </div>
            </main>
          )}

          {paginaAtual === 'Relatórios' && (
            <main className="p-6 md:p-8">
              <h2 className="text-2xl font-bold text-slate-900">
                Relatórios
              </h2>

              <p className="mt-2 text-sm text-slate-500">
                Consulte os resultados e as estatísticas das análises
                documentais.
              </p>

              <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6">
                <p className="text-sm text-slate-500">
                  Os relatórios serão disponibilizados quando a análise
                  documental estiver implementada.
                </p>
              </div>
            </main>
          )}

          {paginaAtual === 'Configurações' && (
            <main className="p-6 md:p-8">
              <h2 className="text-2xl font-bold text-slate-900">
                Configurações
              </h2>

              <p className="mt-2 text-sm text-slate-500">
                Área de configuração da plataforma LEIA.
              </p>

              <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6">
                <h3 className="font-semibold text-slate-800">
                  Preferências do sistema
                </h3>

                <p className="mt-2 text-sm text-slate-500">
                  Futuramente, será possível configurar os critérios
                  de verificação e as preferências da plataforma.
                </p>
              </div>
            </main>
          )}
        </div>
      </div>
    </div>
  )
}
