
import { useEffect, useState } from 'react'
import { FileSearch } from 'lucide-react'

import { supabase } from './lib/supabase'
import Login from './pages/Login'
import Sidebar from './components/layout/Sidebar'
import Header from './components/layout/Header'
import Dashboard from './components/dashboard/Dashboard'
import DocumentUpload from './components/documents/DocumentUpload'
import Processes from './components/processes/Processes'
import Reports from './components/reports/Reports'
import Settings from './components/settings/Settings'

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
    if (aTerminarSessao) return

    setATerminarSessao(true)

    try {
      const { error } = await supabase.auth.signOut()

      if (error) {
        console.error('Erro ao terminar sessão:', error.message)
        window.alert(
          'Não foi possível terminar a sessão. Tente novamente.',
        )
      }
    } catch (error) {
      console.error('Erro inesperado ao terminar sessão:', error)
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

  const utilizador = session.user

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="flex min-h-screen">
        <Sidebar
          paginaAtual={paginaAtual}
          setPaginaAtual={setPaginaAtual}
          user={utilizador}
          onLogout={terminarSessao}
          aTerminarSessao={aTerminarSessao}
        />

        <div className="min-w-0 flex-1">
          <Header
            paginaAtual={paginaAtual}
            setPaginaAtual={setPaginaAtual}
            user={utilizador}
            onLogout={terminarSessao}
            aTerminarSessao={aTerminarSessao}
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

          {paginaAtual === 'Processos' && <Processes />}

          {paginaAtual === 'Relatórios' && <Reports />}

          {paginaAtual === 'Configurações' && <Settings />}
        </div>
      </div>
    </div>
  )
}
