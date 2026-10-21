import { useState } from 'react'
import { LayoutDashboard, Building2, ClipboardList, Settings, ShieldCheck, LogOut, ChevronDown } from 'lucide-react'
import { supabase } from '../../lib/supabase'

const paginasCliente = {
  Dashboard: { title: 'Visão geral', section: 'Dashboard' },
  'Analisar documento': { title: 'Analisar documento', section: 'Análise documental' },
  Processos: { title: 'Processos documentais', section: 'Gestão de processos' },
  Relatórios: { title: 'Relatórios', section: 'Análise de resultados' },
  Configurações: { title: 'Configurações', section: 'Preferências do sistema' },
}
const paginasGestor = {
  'Visão geral': { title: 'Visão geral', section: 'Gestão da plataforma', icon: LayoutDashboard },
  Organizações: { title: 'Organizações', section: 'Gestão da plataforma', icon: Building2 },
  'Pedidos de acesso': { title: 'Pedidos de acesso', section: 'Gestão da plataforma', icon: ClipboardList },
  Configurações: { title: 'Configurações', section: 'Preferências da plataforma', icon: Settings },
}

export default function Header({ paginaAtual, setPaginaAtual, eGestorLEIA = false, user }) {
  const [perfilAberto, setPerfilAberto] = useState(false)
  const paginas = eGestorLEIA ? paginasGestor : paginasCliente
  const atual = paginas[paginaAtual] || Object.values(paginas)[0]
  const navegar = nome => { setPaginaAtual(nome); setPerfilAberto(false) }
  async function terminarSessao() { await supabase.auth.signOut() }
  return <header className="relative z-30 flex min-h-20 flex-wrap items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-8">
    <div className="min-w-0"><div className="mb-1 flex items-center gap-2 text-xs text-slate-400"><span>LEIA</span><span>/</span><span className="truncate font-medium text-blue-600">{atual.section}</span></div><h2 className="truncate text-lg font-bold tracking-tight text-slate-900 sm:text-xl">{atual.title}</h2></div>
    <div className="flex flex-wrap items-center gap-2">{eGestorLEIA && Object.entries(paginasGestor).map(([nome, info]) => { const Icon = info.icon; return <button key={nome} type="button" onClick={() => navegar(nome)} className={`inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${paginaAtual === nome ? 'bg-blue-600 text-white' : 'border border-slate-200 text-slate-600 hover:bg-slate-50'}`}><Icon size={16}/><span className="hidden md:inline">{nome}</span></button> })}
      {!eGestorLEIA && <button type="button" onClick={() => navegar('Analisar documento')} className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700">+ Analisar documento</button>}
      <div className="relative"><button type="button" onClick={() => setPerfilAberto(v => !v)} className="flex items-center gap-2 border-l border-slate-200 pl-3 sm:pl-4"><span className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-50 text-sm font-bold text-blue-700">{eGestorLEIA ? 'GL' : 'JL'}</span><ChevronDown size={15}/></button>
        {perfilAberto && <div className="absolute right-0 top-full mt-2 w-64 rounded-xl border border-slate-200 bg-white p-2 shadow-xl"><div className="border-b border-slate-100 px-3 py-3"><p className="font-semibold text-slate-900">{user?.user_metadata?.nome || user?.email?.split('@')[0] || 'Utilizador'}</p><p className="text-xs text-slate-500">{eGestorLEIA ? 'Gestor global da LEIA' : user?.email}</p></div><button type="button" onClick={() => navegar(eGestorLEIA ? 'Visão geral' : 'Dashboard')} className="w-full rounded-lg px-3 py-2.5 text-left text-sm hover:bg-slate-50">Visão geral</button><button type="button" onClick={() => navegar('Configurações')} className="w-full rounded-lg px-3 py-2.5 text-left text-sm hover:bg-slate-50">Configurações</button><button type="button" onClick={terminarSessao} className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm text-red-600 hover:bg-red-50"><LogOut size={16}/>Terminar sessão</button></div>}
      </div>
    </div>
  </header>
}
