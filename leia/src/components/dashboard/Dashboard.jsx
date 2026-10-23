import { useEffect, useState } from 'react'
import { CalendarDays, FileText, ShieldCheck, Clock, AlertTriangle } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import StatCard from './StatCard'
import ActivityChart from './ActivityChart'
import RecentDocuments from './RecentDocuments'

const API_URL = 'http://localhost:3000'

const initialStats = [
  { title: 'Documentos analisados', value: '—', change: 'A carregar', description: 'documentos registados', icon: FileText, color: 'blue', trend: 'up' },
  { title: 'Revisões concluídas', value: '—', change: 'A carregar', description: 'documentos sem campos pendentes', icon: ShieldCheck, color: 'green', trend: 'up' },
  { title: 'Aguardam revisão', value: '—', change: 'A carregar', description: 'documentos com campos pendentes', icon: Clock, color: 'amber', trend: 'up' },
  { title: 'Divergências registadas', value: '—', change: 'A carregar', description: 'correções ou rejeições humanas', icon: AlertTriangle, color: 'red', trend: 'up' },
]

function camposValidados(doc) {
  return Array.isArray(doc?.resultado_validado?.campos) ? doc.resultado_validado.campos : []
}

function contarPendentes(doc) {
  const r = doc?.resultado_validado
  if (Number.isFinite(Number(r?.total_campos_pendentes))) return Number(r.total_campos_pendentes)
  if (r) return camposValidados(doc).filter(c => ['pendente_revisao', 'pendente'].includes(c?.estado_validacao)).length
  return Array.isArray(doc?.campos_para_revisao) ? doc.campos_para_revisao.length : 0
}

function contarDivergencias(doc) {
  const r = doc?.resultado_validado
  if (!r) return 0
  if (Number.isFinite(Number(r.total_divergencias))) return Number(r.total_divergencias)
  if (Number.isFinite(Number(r.divergencias_registadas))) return Number(r.divergencias_registadas)
  return camposValidados(doc).filter(c =>
    ['corrigido', 'rejeitado'].includes(c?.estado_validacao) ||
    ['corrigido', 'rejeitado'].includes(c?.decisao_humana)
  ).length
}

export default function Dashboard() {
  const [stats, setStats] = useState(initialStats)
  const [erro, setErro] = useState(false)
  const [mensagemErro, setMensagemErro] = useState('')

  useEffect(() => {
    let ativo = true
    async function carregarEstatisticas() {
      try {
        const { data: { session }, error: erroSessao } = await supabase.auth.getSession()
        if (erroSessao) throw new Error('Não foi possível verificar a sessão.')
        if (!session?.access_token) throw new Error('Sessão não encontrada. Inicia sessão novamente.')

        // Usa a mesma rota que fornece o resultado consolidado da revisão humana.
        const resposta = await fetch(`${API_URL}/api/revisao/documentos/fila`, {
          method: 'GET',
          headers: { Authorization: `Bearer ${session.access_token}` },
        })
        const resultado = await resposta.json()
        if (!resposta.ok || !resultado.sucesso) {
          throw new Error(resultado.mensagem || 'Não foi possível carregar os documentos.')
        }

        const documentos = Array.isArray(resultado.documentos) ? resultado.documentos : []
        const concluidos = documentos.filter(doc =>
          ['revisao_concluida', 'sem_revisao_necessaria'].includes(doc?.resultado_validado?.estado)
        ).length
        const pendentes = documentos.filter(doc => contarPendentes(doc) > 0).length
        const divergencias = documentos.reduce((total, doc) => total + contarDivergencias(doc), 0)

        if (!ativo) return
        setStats([
          { ...initialStats[0], value: documentos.length.toLocaleString('pt-PT'), change: 'Total atual', description: 'documentos registados' },
          { ...initialStats[1], value: concluidos.toLocaleString('pt-PT'), change: 'Resultado consolidado', description: 'sem campos pendentes de revisão' },
          { ...initialStats[2], value: pendentes.toLocaleString('pt-PT'), change: 'Resultado consolidado', description: 'documentos com campos por decidir' },
          { ...initialStats[3], value: divergencias.toLocaleString('pt-PT'), change: 'Histórico humano', description: 'correções ou rejeições registadas' },
        ])
        setErro(false)
        setMensagemErro('')
      } catch (error) {
        console.error('Erro ao carregar estatísticas:', error.message)
        if (!ativo) return
        setStats(initialStats.map(stat => ({ ...stat, value: '—', change: 'Indisponível', description: 'não foi possível carregar os dados' })))
        setMensagemErro(error.message)
        setErro(true)
      }
    }
    carregarEstatisticas()
    return () => { ativo = false }
  }, [])

  return (
    <main className="space-y-8 p-6 md:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">Bem-vindo à LEIA</h2>
          <p className="mt-2 text-sm text-slate-500">Acompanhe os documentos, as revisões humanas e as divergências registadas.</p>
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-600">
          <CalendarDays size={17} className="text-slate-400" /> Todos os documentos
        </div>
      </div>
      {erro && <div role="alert" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">Não foi possível obter os dados reais. {mensagemErro}</div>}
      <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(stat => <StatCard key={stat.title} {...stat} />)}
      </section>
      <ActivityChart />
      <RecentDocuments />
    </main>
  )
}
