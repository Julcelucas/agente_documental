import { useEffect, useState } from 'react'
import { FileSearch, LoaderCircle } from 'lucide-react'
import { supabase } from './lib/supabase'
import Login from './pages/Login'
import Sidebar from './components/layout/Sidebar'
import Header from './components/layout/Header'
import Dashboard from './components/dashboard/Dashboard'
import DocumentUpload from './components/documents/DocumentUpload'
import Processes from './components/processes/Processes'
import Reports from './components/reports/Reports'
import Settings from './components/settings/Settings'
import AdminLEIA from './components/admin/AdminLEIA'
import PedidoAcesso from './pages/PedidoAcesso'
import AceitarConvite from './pages/AceitarConvite'

const API_URL = 'http://localhost:3000'

export default function App() {
  const [paginaAtual, setPaginaAtual] = useState('Dashboard')
  const [session, setSession] = useState(null)
  const [aVerificarSessao, setAVerificarSessao] = useState(true)
  const [eGestorLEIA, setEGestorLEIA] = useState(false)
  const [aVerificarPermissao, setAVerificarPermissao] = useState(true)

  useEffect(() => {
    let ativo = true
    supabase.auth.getSession().then(({ data }) => {
      if (!ativo) return
      setSession(data.session)
      setAVerificarSessao(false)
    })
    const { data: listener } = supabase.auth.onAuthStateChange((_event, novaSessao) => {
      if (!ativo) return
      setSession(novaSessao)
      setAVerificarSessao(false)
    })
    return () => { ativo = false; listener.subscription.unsubscribe() }
  }, [])

  useEffect(() => {
    const tratarNavegacao = event => { if (event.detail) setPaginaAtual(event.detail) }
    window.addEventListener('leia:navegar', tratarNavegacao)
    return () => window.removeEventListener('leia:navegar', tratarNavegacao)
  }, [])

  useEffect(() => {
    let ativo = true
    async function verificarPermissaoGlobal() {
      if (!session?.access_token) {
        setEGestorLEIA(false)
        setAVerificarPermissao(false)
        return
      }
      setAVerificarPermissao(true)
      try {
        const resposta = await fetch(`${API_URL}/api/gestor/pedidos-acesso`, {
          headers: { Authorization: `Bearer ${session.access_token}` },
        })
        if (!ativo) return
        const eGestor = resposta.ok
        setEGestorLEIA(eGestor)
        if (eGestor) setPaginaAtual(atual => ['Visão geral', 'Organizações', 'Pedidos de acesso', 'Configurações'].includes(atual) ? atual : 'Visão geral')
        else setPaginaAtual(atual => ['Visão geral', 'Organizações', 'Pedidos de acesso'].includes(atual) || atual === 'Configurações' && false ? 'Dashboard' : atual === 'Administração LEIA' ? 'Dashboard' : atual)
      } catch {
        if (ativo) { setEGestorLEIA(false); setPaginaAtual(atual => atual === 'Administração LEIA' ? 'Dashboard' : atual) }
      } finally { if (ativo) setAVerificarPermissao(false) }
    }
    verificarPermissaoGlobal()
    return () => { ativo = false }
  }, [session?.access_token])

  if (window.location.pathname === '/solicitar-acesso') return <PedidoAcesso />
  if (window.location.pathname === '/aceitar-convite') return <AceitarConvite />
  if (aVerificarSessao || session && aVerificarPermissao) return <div className="flex min-h-screen items-center justify-center bg-slate-50"><LoaderCircle className="animate-spin text-blue-600" size={28} /></div>
  if (!session) return <Login />

  const paginasGestor = ['Visão geral', 'Organizações', 'Pedidos de acesso', 'Configurações']
  const paginaVisivel = eGestorLEIA ? (paginasGestor.includes(paginaAtual) ? paginaAtual : 'Visão geral') : paginaAtual

  return <div className="min-h-screen bg-slate-50">
    <Sidebar paginaAtual={paginaVisivel} setPaginaAtual={setPaginaAtual} user={session.user} eGestorLEIA={eGestorLEIA} />
    <div className="min-h-screen min-w-0 lg:pl-72">
      <Header paginaAtual={paginaVisivel} setPaginaAtual={setPaginaAtual} user={session.user} eGestorLEIA={eGestorLEIA} />
      <main className="mx-auto w-full max-w-[1600px] p-4 sm:p-6 lg:p-8">
        {eGestorLEIA ? <AdminLEIA paginaAtual={paginaVisivel} /> : <>
          {paginaAtual === 'Dashboard' && <Dashboard />}
          {paginaAtual === 'Analisar documento' && <section><div className="mb-6 flex items-center gap-3"><div className="rounded-xl bg-blue-50 p-3 text-blue-600"><FileSearch size={22} /></div><div><h1 className="text-2xl font-bold text-slate-900">Analisar documento</h1><p className="text-sm text-slate-500">Extrai, analisa e revê informações documentais.</p></div></div><DocumentUpload /></section>}
          {paginaAtual === 'Processos' && <Processes />}
          {paginaAtual === 'Relatórios' && <Reports />}
          {paginaAtual === 'Configurações' && <Settings />}
        </>}
      </main>
    </div>
  </div>
}
