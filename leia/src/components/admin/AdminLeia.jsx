import { useCallback, useEffect, useState } from 'react'
import { Building2, Users, Files, RefreshCw, Trash2, CheckCircle2, XCircle, Clock3, ShieldCheck, Settings, CircleAlert } from 'lucide-react'
import { supabase } from '../../lib/supabase'

const API = 'http://localhost:3000/api/gestor'
const dataFormatada = valor => valor ? new Date(valor).toLocaleDateString('pt-PT') : '—'
const estadoLabel = estado => ({ ativa: 'Ativa', pendente: 'Pendente', recusada: 'Recusada', suspensa: 'Suspensa', aprovado: 'Aprovado', recusado: 'Recusado' }[estado] || estado || '—')

function Cartao({ titulo, valor, descricao, Icone }) {
  return <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-start justify-between gap-3"><div><p className="text-sm font-medium text-slate-500">{titulo}</p><p className="mt-2 text-3xl font-semibold text-slate-900">{valor}</p><p className="mt-1 text-xs text-slate-500">{descricao}</p></div><div className="rounded-xl bg-blue-50 p-3 text-blue-700"><Icone size={21}/></div></div></div>
}

export default function AdminLEIA({ paginaAtual = 'Visão geral' }) {
  const [resumo, setResumo] = useState({ organizacoes: 0, membros: 0, documentos: 0 })
  const [organizacoes, setOrganizacoes] = useState([])
  const [pedidos, setPedidos] = useState([])
  const [aCarregar, setACarregar] = useState(true)
  const [emProcessamento, setEmProcessamento] = useState(null)
  const [erro, setErro] = useState('')
  const [mensagem, setMensagem] = useState('')

  const obterToken = useCallback(async () => {
    const { data, error } = await supabase.auth.getSession()
    if (error) throw error
    if (!data.session?.access_token) throw new Error('A sessão expirou. Inicia sessão novamente.')
    return data.session.access_token
  }, [])

  const carregarDados = useCallback(async () => {
    setACarregar(true); setErro('')
    try {
      const token = await obterToken()
      const opcoes = { headers: { Authorization: `Bearer ${token}` } }
      const respostas = await Promise.all([
        fetch(`${API}/resumo`, opcoes), fetch(`${API}/organizacoes`, opcoes), fetch(`${API}/pedidos-acesso`, opcoes),
      ])
      const dados = await Promise.all(respostas.map(r => r.json()))
      const falha = respostas.findIndex(r => !r.ok)
      if (falha >= 0) throw new Error(dados[falha]?.mensagem || 'Não foi possível carregar a administração da LEIA.')
      setResumo(dados[0].resumo || { organizacoes: 0, membros: 0, documentos: 0 })
      setOrganizacoes(dados[1].organizacoes || [])
      setPedidos(dados[2].pedidos || [])
    } catch (e) { setErro(e.message || 'Não foi possível carregar os dados.') }
    finally { setACarregar(false) }
  }, [obterToken])

  useEffect(() => { carregarDados() }, [carregarDados])

  async function decidirPedido(pedido, decisao) {
    const acao = decisao === 'aprovar' ? 'aprovar' : 'recusar'
    const pergunta = acao === 'aprovar' ? `Aprovar o pedido de ${pedido.nome_organizacao}? Será criada a organização e enviado um convite ao responsável.` : `Recusar o pedido de ${pedido.nome_organizacao}?`
    if (!window.confirm(pergunta)) return
    setEmProcessamento(pedido.id); setErro(''); setMensagem('')
    try {
      const token = await obterToken()
      const resposta = await fetch(`${API}/pedidos-acesso/${pedido.id}/decisao`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ decisao: acao }) })
      const dados = await resposta.json()
      if (!resposta.ok) throw new Error(dados.mensagem || 'Não foi possível atualizar o pedido.')
      setMensagem(dados.mensagem || `Pedido ${acao === 'aprovar' ? 'aprovado' : 'recusado'} com sucesso.`)
      await carregarDados()
    } catch (e) { setErro(e.message || 'Não foi possível atualizar o pedido.') }
    finally { setEmProcessamento(null) }
  }

  async function removerOrganizacao(org) {
    if (!window.confirm(`ATENÇÃO: remover permanentemente a organização "${org.nome}"?\n\nEsta ação elimina os membros e os registos de documentos associados. Não pode ser anulada.`)) return
    setEmProcessamento(org.id); setErro(''); setMensagem('')
    try {
      const token = await obterToken()
      const resposta = await fetch(`${API}/organizacoes/${org.id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } })
      const dados = await resposta.json()
      if (!resposta.ok) throw new Error(dados.mensagem || 'Não foi possível remover a organização.')
      setMensagem(dados.mensagem || 'Organização removida com sucesso.'); await carregarDados()
    } catch (e) { setErro(e.message || 'Não foi possível remover a organização.') }
    finally { setEmProcessamento(null) }
  }

  const pendentes = pedidos.filter(p => p.estado === 'pendente')
  const titulo = ({ 'Visão geral': 'Visão geral da plataforma', Organizações: 'Gestão de organizações', 'Pedidos de acesso': 'Pedidos de acesso', Configurações: 'Configurações da plataforma' })[paginaAtual] || 'Administração global da LEIA'
  return <div className="space-y-6 pb-8">
    <div className="flex flex-wrap items-center justify-between gap-3"><div><div className="flex items-center gap-2 text-sm font-semibold text-blue-700"><ShieldCheck size={19}/> Área interna da LEIA</div><h1 className="mt-2 text-2xl font-semibold text-slate-900">{titulo}</h1><p className="mt-1 text-sm text-slate-500">Gestão interna da plataforma, separada das organizações clientes.</p></div><button type="button" onClick={carregarDados} disabled={aCarregar} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"><RefreshCw size={16} className={aCarregar ? 'animate-spin' : ''}/>Atualizar dados</button></div>
    {erro && <div role="alert" className="flex gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"><CircleAlert size={18}/>{erro}</div>}
    {mensagem && <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">{mensagem}</div>}

    {paginaAtual === 'Visão geral' && <>
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"><Cartao titulo="Organizações registadas" valor={resumo.organizacoes} descricao="Empresas e organizações na LEIA" Icone={Building2}/><Cartao titulo="Membros e colaboradores" valor={resumo.membros} descricao="Adesões registadas na plataforma" Icone={Users}/><Cartao titulo="Documentos" valor={resumo.documentos} descricao="Documentos guardados pelas organizações" Icone={Files}/></section>
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"><h2 className="font-semibold text-slate-900">Atividade que requer atenção</h2><p className="mt-1 text-sm text-slate-500">Existem <strong>{pendentes.length}</strong> pedido(s) de acesso pendentes de decisão.</p><button type="button" onClick={() => window.dispatchEvent(new CustomEvent('leia:navegar', { detail: 'Pedidos de acesso' }))} className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">Consultar pedidos</button></section>
    </>}

    {paginaAtual === 'Organizações' && <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"><div className="border-b border-slate-100 px-5 py-4"><h2 className="font-semibold text-slate-900">Organizações registadas</h2><p className="mt-1 text-sm text-slate-500">Consulta a atividade e gere o acesso de cada organização.</p></div>{aCarregar ? <p className="p-8 text-center text-sm text-slate-500">A carregar organizações…</p> : !organizacoes.length ? <p className="p-8 text-center text-sm text-slate-500">Ainda não existem organizações registadas.</p> : <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{['Organização','Estado','Membros','Documentos','Registada em','Ação'].map(x=><th key={x} className="px-5 py-3 font-medium">{x}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{organizacoes.map(org=><tr key={org.id}><td className="px-5 py-4"><p className="font-medium text-slate-900">{org.nome}</p><p className="text-xs text-slate-500">{org.email_contacto}</p></td><td className="px-5 py-4">{estadoLabel(org.estado)}</td><td className="px-5 py-4">{org.total_membros ?? 0}</td><td className="px-5 py-4">{org.total_documentos ?? 0}</td><td className="px-5 py-4">{dataFormatada(org.criado_em)}</td><td className="px-5 py-4"><button type="button" disabled={emProcessamento===org.id} onClick={()=>removerOrganizacao(org)} className="inline-flex items-center gap-2 rounded-lg border border-red-200 px-3 py-2 text-xs text-red-700 hover:bg-red-50 disabled:opacity-50"><Trash2 size={14}/>{emProcessamento===org.id?'A remover…':'Remover'}</button></td></tr>)}</tbody></table></div>}</section>}

    {paginaAtual === 'Pedidos de acesso' && <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"><div className="flex items-center justify-between border-b border-slate-100 px-5 py-4"><div><h2 className="font-semibold text-slate-900">Pedidos de acesso</h2><p className="mt-1 text-sm text-slate-500">Analisa os pedidos recebidos para aderir à plataforma.</p></div><span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1 text-xs text-amber-700"><Clock3 size={14}/>{pendentes.length} pendente(s)</span></div>{aCarregar ? <p className="p-8 text-center text-sm text-slate-500">A carregar pedidos…</p> : !pedidos.length ? <p className="p-8 text-center text-sm text-slate-500">Não existem pedidos de acesso.</p> : <div className="overflow-x-auto"><table className="w-full min-w-[850px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{['Organização','Responsável','Setor','Estado','Data','Decisão'].map(x=><th key={x} className="px-5 py-3 font-medium">{x}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{pedidos.map(p=><tr key={p.id}><td className="px-5 py-4"><p className="font-medium">{p.nome_organizacao}</p><p className="text-xs text-slate-500">{p.email_contacto}</p></td><td className="px-5 py-4">{p.nome_responsavel}</td><td className="px-5 py-4">{p.setor_atividade||'—'}</td><td className="px-5 py-4">{estadoLabel(p.estado)}</td><td className="px-5 py-4">{dataFormatada(p.criado_em)}</td><td className="px-5 py-4">{p.estado==='pendente' ? <div className="flex gap-2"><button type="button" disabled={emProcessamento===p.id} onClick={()=>decidirPedido(p,'aprovar')} className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-2 text-xs text-white disabled:opacity-50"><CheckCircle2 size={14}/>Aprovar</button><button type="button" disabled={emProcessamento===p.id} onClick={()=>decidirPedido(p,'recusar')} className="inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-xs text-slate-600 disabled:opacity-50"><XCircle size={14}/>Recusar</button></div> : <span className="text-xs text-slate-400">Decidido</span>}</td></tr>)}</tbody></table></div>}</section>}

    {paginaAtual === 'Configurações' && <section className="max-w-3xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"><div className="flex items-center gap-3"><div className="rounded-xl bg-blue-50 p-3 text-blue-700"><Settings size={22}/></div><div><h2 className="font-semibold text-slate-900">Configurações da plataforma</h2><p className="text-sm text-slate-500">Preferências administrativas globais da LEIA.</p></div></div><div className="mt-5 rounded-xl bg-slate-50 p-4"><p className="text-sm font-medium text-slate-800">Área de configuração</p><p className="mt-1 text-sm leading-6 text-slate-600">As opções globais ainda não estão disponíveis. As preferências de revisão documental das organizações continuam a ser geridas na área de Configurações de cada organização.</p></div></section>}
  </div>
}
