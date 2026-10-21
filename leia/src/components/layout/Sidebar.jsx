import { useState } from 'react'
import {
  LayoutDashboard, FileSearch, Files, ChartNoAxesCombined, Settings,
  ShieldCheck, LogOut, LoaderCircle, UserRound, ChevronDown, X,
} from 'lucide-react'
import { supabase } from '../../lib/supabase'

const navegacaoEmpresa = [
  { secao: 'PRINCIPAL', itens: [
    { nome: 'Dashboard', icon: LayoutDashboard },
    { nome: 'Analisar documento', icon: FileSearch },
    { nome: 'Processos', icon: Files },
  ]},
  { secao: 'GESTÃO', itens: [
    { nome: 'Relatórios', icon: ChartNoAxesCombined },
    { nome: 'Configurações', icon: Settings },
  ]},
]

export default function Sidebar({ paginaAtual, setPaginaAtual, user, eGestorLEIA = false }) {
  const [menuPerfilAberto, setMenuPerfilAberto] = useState(false)
  const [aTerminarSessao, setATerminarSessao] = useState(false)
  const [erroSessao, setErroSessao] = useState('')
  const [menuMovelAberto, setMenuMovelAberto] = useState(false)

  const nome = user?.user_metadata?.nome || user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Utilizador'
  const secoes = eGestorLEIA
    ? [{ secao: 'ADMINISTRAÇÃO', itens: [{ nome: 'Administração LEIA', icon: ShieldCheck }] }]
    : navegacaoEmpresa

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
  }

  return (
    <>
      <button type="button" onClick={() => setMenuMovelAberto(true)} className="fixed left-4 top-5 z-40 rounded-lg border border-slate-200 bg-white p-2 text-slate-700 shadow-sm lg:hidden" aria-label="Abrir menu"><Files size={20} /></button>
      {menuMovelAberto && <button type="button" aria-label="Fechar menu" onClick={() => setMenuMovelAberto(false)} className="fixed inset-0 z-40 bg-slate-950/40 lg:hidden" />}
      <aside className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-slate-200 bg-white transition-transform duration-200 ${menuMovelAberto ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0`}>
        <div className="flex h-20 items-center justify-between border-b border-slate-100 px-6">
          <div className="flex items-center gap-3"><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white"><ShieldCheck size={22} /></div><div><p className="text-lg font-bold tracking-tight text-slate-900">LEIA</p><p className="text-[11px] text-slate-500">{eGestorLEIA ? 'Gestão da plataforma' : 'Intelligent Analysis'}</p></div></div>
          <button type="button" onClick={() => setMenuMovelAberto(false)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 lg:hidden" aria-label="Fechar menu"><X size={18} /></button>
        </div>
        <div className="px-5 pt-6"><p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">{eGestorLEIA ? 'Área interna' : 'Espaço de trabalho'}</p><div className="rounded-xl border border-slate-100 bg-slate-50 px-3 py-3"><div className="flex items-center gap-3"><div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-100 text-blue-700">{eGestorLEIA ? <ShieldCheck size={18} /> : <UserRound size={18} />}</div><div className="min-w-0"><p className="truncate text-sm font-semibold text-slate-800">{eGestorLEIA ? 'Gestor LEIA' : 'Conta da LEIA'}</p><p className="truncate text-xs text-slate-500">{eGestorLEIA ? 'Administração global' : nome}</p></div></div></div></div>
        <nav className="flex-1 space-y-7 overflow-y-auto px-5 py-7">
          {secoes.map((secao) => <div key={secao.secao}><p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">{secao.secao}</p><div className="space-y-1">{secao.itens.map(({ nome: itemNome, icon: Icon }) => { const ativo = paginaAtual === itemNome; return <button key={itemNome} type="button" onClick={() => { setPaginaAtual(itemNome); setMenuMovelAberto(false) }} className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-medium transition-colors ${ativo ? 'bg-blue-50 text-blue-700' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}`}><Icon size={19} className={ativo ? 'text-blue-600' : 'text-slate-400'} /><span>{itemNome}</span>{ativo && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-blue-600" />}</button> })}</div></div>)}
        </nav>
        <div className="border-t border-slate-100 p-5"><button type="button" onClick={() => setMenuPerfilAberto(!menuPerfilAberto)} className="flex w-full items-center gap-3 rounded-xl p-2 text-left hover:bg-slate-50"><div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-sm font-bold text-slate-700">{eGestorLEIA ? 'GL' : 'JL'}</div><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold text-slate-800">{nome}</p><p className="truncate text-xs text-slate-500">{user?.email || 'Sessão autenticada'}</p></div><ChevronDown size={16} className={`text-slate-400 transition-transform ${menuPerfilAberto ? 'rotate-180' : ''}`} /></button>
          {menuPerfilAberto && <div className="mt-2 rounded-xl border border-slate-100 bg-white p-2 shadow-sm"><button type="button" disabled={aTerminarSessao} onClick={terminarSessao} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-red-600 hover:bg-red-50 disabled:opacity-60"><LogOut size={16} />{aTerminarSessao ? 'A terminar sessão...' : 'Terminar sessão'}</button>{erroSessao && <p role="alert" className="px-3 py-2 text-xs text-red-600">{erroSessao}</p>}</div>}
        </div>
      </aside>
    </>
  )
}
