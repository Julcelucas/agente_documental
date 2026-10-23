import { useCallback, useEffect, useMemo, useState } from 'react'
import { Files, FileText, Search, RefreshCw, LoaderCircle, CircleAlert, CheckCircle2, AlertTriangle, History, Check, Pencil, XCircle, Eye, Download } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { jsPDF } from 'jspdf'
import * as XLSX from 'xlsx'

const API_URL = 'http://localhost:3000'
const formatarData = valor => {
  if (!valor) return '—'
  const data = new Date(valor)
  return Number.isNaN(data.getTime()) ? '—' : new Intl.DateTimeFormat('pt-PT', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(data)
}
const decisaoLabel = { confirmado: 'Confirmado', corrigido: 'Corrigido', rejeitado: 'Rejeitado' }
const decisaoEstilo = { confirmado: 'bg-emerald-50 text-emerald-700', corrigido: 'bg-blue-50 text-blue-700', rejeitado: 'bg-rose-50 text-rose-700' }

export default function Processes() {
  const [documentos, setDocumentos] = useState([])
  const [documentoId, setDocumentoId] = useState('')
  const [pesquisa, setPesquisa] = useState('')
  const [aCarregar, setACarregar] = useState(true)
  const [aGuardar, setAGuardar] = useState(false)
  const [erro, setErro] = useState('')
  const [mensagem, setMensagem] = useState('')
  const [campoAtivo, setCampoAtivo] = useState(null)
  const [valorCorrigido, setValorCorrigido] = useState('')
  const [motivo, setMotivo] = useState('')

  const obterToken = useCallback(async () => {
    const { data, error } = await supabase.auth.getSession()
    if (error || !data.session?.access_token) throw new Error('A sessão expirou. Inicia sessão novamente.')
    return data.session.access_token
  }, [])

  const carregarFila = useCallback(async () => {
    setACarregar(true); setErro('')
    try {
      const token = await obterToken()
      const resposta = await fetch(`${API_URL}/api/revisao/documentos/fila`, { headers: { Authorization: `Bearer ${token}` } })
      const resultado = await resposta.json()
      if (!resposta.ok || !resultado.sucesso) throw new Error(resultado.mensagem || 'Não foi possível carregar a fila de revisão.')
      const lista = resultado.documentos || []
      setDocumentos(lista)
      setDocumentoId(atual => lista.some(item => item.id === atual) ? atual : (lista[0]?.id || ''))
    } catch (error) {
      setErro(error instanceof TypeError ? 'Não foi possível contactar a API da LEIA.' : error.message)
    } finally { setACarregar(false) }
  }, [obterToken])

  useEffect(() => { carregarFila() }, [carregarFila])
  const documentosFiltrados = useMemo(() => {
    const termo = pesquisa.trim().toLowerCase()
    return documentos.filter(doc => !termo || String(doc.nome_arquivo || '').toLowerCase().includes(termo) || String(doc.id || '').toLowerCase().includes(termo))
  }, [documentos, pesquisa])
  const selecionado = documentos.find(doc => doc.id === documentoId) || null
  const totalPendentes = documentos.reduce((total, doc) => total + (doc.campos_para_revisao?.length || 0), 0)
  const totalHistorico = documentos.reduce((total, doc) => total + (doc.historico_revisao?.length || 0), 0)

  function obterRelatorio() {
    if (!selecionado?.resultado_validado) {
      setErro('O resultado consolidado ainda não está disponível para exportação.')
      return null
    }

    return {
      titulo: 'Relatório de análise documental — LEIA',
      gerado_em: new Date().toISOString(),
      documento: {
        id: selecionado.id,
        nome_arquivo: selecionado.nome_arquivo,
        tipo_documento: selecionado.tipo_documento,
        criado_em: selecionado.criado_em,
      },
      resultado_validado: selecionado.resultado_validado,
      historico_revisao: selecionado.historico_revisao || [],
      nota: 'Este relatório reúne a análise automática e as decisões humanas registadas. Não constitui prova de autenticidade documental.',
    }
  }

  function nomeBaseRelatorio() {
    return `relatorio-leia-${String(selecionado?.nome_arquivo || 'documento').replace(/[^a-zA-Z0-9._-]+/g, '_').slice(0, 100)}`
  }

  function descarregarFicheiro(conteudo, tipo, extensao) {
    const ficheiro = new Blob([conteudo], { type: tipo })
    const url = URL.createObjectURL(ficheiro)
    const link = document.createElement('a')
    link.href = url
    link.download = `${nomeBaseRelatorio()}.${extensao}`
    document.body.appendChild(link)
    link.click()
    link.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  function exportarRelatorioJSON() {
    const relatorio = obterRelatorio()
    if (!relatorio) return
    descarregarFicheiro(JSON.stringify(relatorio, null, 2), 'application/json;charset=utf-8', 'json')
    setMensagem('Relatório JSON exportado.')
    setErro('')
  }

  function exportarRelatorioExcel() {
    const relatorio = obterRelatorio()
    if (!relatorio) return
    const resultado = relatorio.resultado_validado
    const campos = (resultado.campos || []).map(campo => ({
      Campo: campo.nome || '',
      'Valor original da IA': campo.valor_original ?? '',
      'Valor validado': campo.valor_validado ?? '',
      'Estado da validação': campo.estado_validacao || '',
      'Decisão humana': campo.decisao_humana || '',
      'Confiança da IA': campo.confianca || '',
      Evidência: campo.evidencia || '',
      Página: campo.pagina_origem ?? '',
      'Motivo da revisão': campo.motivo_revisao_humana || campo.motivo_revisao || '',
      'Revisto em': campo.revisto_em || '',
    }))
    const historico = (relatorio.historico_revisao || []).map(item => ({
      Campo: item.campo_nome || '',
      Decisão: item.decisao || '',
      'Valor original': item.valor_original ?? '',
      'Valor final': item.valor_final ?? '',
      Motivo: item.motivo || '',
      'Revisor ID': item.revisor_id || '',
      'Data da decisão': item.criado_em || '',
    }))
    const alertas = [
      ...(resultado.alertas || []).map(alerta => ({ Tipo: 'Alerta', Descrição: typeof alerta === 'string' ? alerta : JSON.stringify(alerta) })),
      ...(resultado.problemas_ocr || []).map(problema => ({ Tipo: 'Problema de OCR', Descrição: problema.motivo || problema.evidencia || JSON.stringify(problema), Evidência: problema.evidencia || '', Página: problema.pagina_origem ?? '' })),
    ]
    const resumo = [
      { Indicador: 'Documento', Valor: relatorio.documento.nome_arquivo || '' },
      { Indicador: 'ID do documento', Valor: relatorio.documento.id || '' },
      { Indicador: 'Tipo de documento', Valor: resultado.tipo_documento || '' },
      { Indicador: 'Data de registo', Valor: relatorio.documento.criado_em || '' },
      { Indicador: 'Estado da revisão', Valor: resultado.estado || '' },
      { Indicador: 'Campos pendentes', Valor: resultado.campos_pendentes ?? 0 },
      { Indicador: 'Decisões humanas', Valor: resultado.decisoes_humanas ?? 0 },
      { Indicador: 'Divergências registadas', Valor: resultado.divergencias_registadas ?? 0 },
      { Indicador: 'Estado de autenticidade', Valor: resultado.autenticidade?.estado || 'nao_verificada' },
      { Indicador: 'Nota', Valor: relatorio.nota },
    ]
    const livro = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(livro, XLSX.utils.json_to_sheet(resumo), 'Resumo')
    XLSX.utils.book_append_sheet(livro, XLSX.utils.json_to_sheet(campos), 'Campos')
    XLSX.utils.book_append_sheet(livro, XLSX.utils.json_to_sheet(historico.length ? historico : [{ Informação: 'Sem decisões humanas registadas.' }]), 'Revisões')
    XLSX.utils.book_append_sheet(livro, XLSX.utils.json_to_sheet(alertas.length ? alertas : [{ Tipo: 'Informação', Descrição: 'Sem alertas ou problemas de OCR registados.' }]), 'Alertas e OCR')
    XLSX.writeFile(livro, `${nomeBaseRelatorio()}.xlsx`)
    setMensagem('Relatório Excel exportado.')
    setErro('')
  }

  function exportarRelatorioPDF() {
    const relatorio = obterRelatorio()
    if (!relatorio) return
    const resultado = relatorio.resultado_validado
    const pdf = new jsPDF({ unit: 'mm', format: 'a4' })
    const margem = 16
    const largura = 178
    let y = 18

    const escrever = (texto, opcoes = {}) => {
      const tamanho = opcoes.tamanho || 10
      const espaco = opcoes.espaco ?? 2
      pdf.setFont('helvetica', opcoes.negrito ? 'bold' : 'normal')
      pdf.setFontSize(tamanho)
      const linhas = pdf.splitTextToSize(String(texto ?? '—'), largura)
      const altura = linhas.length * (tamanho * 0.42) + espaco
      if (y + altura > 280) { pdf.addPage(); y = 18 }
      pdf.text(linhas, margem, y)
      y += altura
    }

    escrever('LEIA — Relatório de análise documental', { tamanho: 16, negrito: true, espaco: 5 })
    escrever(`Documento: ${relatorio.documento.nome_arquivo || 'Sem nome'}`, { tamanho: 11, negrito: true })
    escrever(`Tipo: ${resultado.tipo_documento || 'Não identificado'}`)
    escrever(`ID: ${relatorio.documento.id || '—'}`)
    escrever(`Registado em: ${formatarData(relatorio.documento.criado_em)}`)
    escrever(`Relatório gerado em: ${formatarData(relatorio.gerado_em)}`)
    escrever(`Estado da revisão: ${resultado.estado}`)
    escrever(`Campos pendentes: ${resultado.campos_pendentes} | Decisões humanas: ${resultado.decisoes_humanas} | Divergências: ${resultado.divergencias_registadas}`, { espaco: 4 })
    escrever('Resumo', { tamanho: 12, negrito: true, espaco: 1 })
    escrever(resultado.resumo || 'Sem resumo disponível.', { espaco: 4 })
    escrever('Campos consolidados', { tamanho: 12, negrito: true, espaco: 2 })
    ;(resultado.campos || []).forEach((campo, indice) => {
      escrever(`${indice + 1}. ${campo.nome || 'Campo sem nome'} — ${campo.estado_validacao || 'sem estado'}`, { negrito: true, espaco: 1 })
      escrever(`Valor original: ${campo.valor_original || 'Sem valor'}`)
      escrever(`Valor validado: ${campo.estado_validacao === 'rejeitado' ? 'REJEITADO — não utilizar' : campo.valor_validado ?? 'Pendente / sem valor disponível'}`)
      if (campo.confianca) escrever(`Confiança da IA: ${campo.confianca}`)
      if (campo.evidencia) escrever(`Evidência: ${campo.evidencia}`)
      if (campo.pagina_origem != null) escrever(`Página: ${campo.pagina_origem}`)
      if (campo.motivo_revisao_humana || campo.motivo_revisao) escrever(`Nota: ${campo.motivo_revisao_humana || campo.motivo_revisao}`)
      y += 1
    })
    escrever('Alertas e problemas de OCR', { tamanho: 12, negrito: true, espaco: 2 })
    const alertas = resultado.alertas || []
    if (!alertas.length && !(resultado.problemas_ocr || []).length) escrever('Sem alertas ou problemas de OCR registados.')
    alertas.forEach(alerta => escrever(`• ${typeof alerta === 'string' ? alerta : JSON.stringify(alerta)}`))
    ;(resultado.problemas_ocr || []).forEach(problema => escrever(`• ${problema.motivo || problema.evidencia || 'Problema de OCR'}${problema.pagina_origem != null ? ` (página ${problema.pagina_origem})` : ''}`))
    escrever('Histórico de revisão humana', { tamanho: 12, negrito: true, espaco: 2 })
    const historico = relatorio.historico_revisao || []
    if (!historico.length) escrever('Sem decisões humanas registadas.')
    historico.forEach(item => {
      escrever(`${item.campo_nome || 'Campo'} — ${decisaoLabel[item.decisao] || item.decisao}`, { negrito: true, espaco: 1 })
      escrever(`Original: ${item.valor_original ?? 'Sem valor'} | Final: ${item.decisao === 'rejeitado' ? 'Rejeitado' : item.valor_final ?? 'Sem valor'}`)
      if (item.motivo) escrever(`Motivo: ${item.motivo}`)
      escrever(`Data: ${formatarData(item.criado_em)}`)
    })
    escrever(`Autenticidade: ${resultado.autenticidade?.estado || 'nao_verificada'}. A análise textual e a revisão humana não comprovam, por si só, a autenticidade documental.`, { negrito: true, espaco: 2 })
    escrever(relatorio.nota, { tamanho: 8 })
    pdf.save(`${nomeBaseRelatorio()}.pdf`)
    setMensagem('Relatório PDF exportado.')
    setErro('')
  }

  async function registarDecisao(campo, decisao, motivoFornecido = motivo) {
    if (decisao === 'corrigido' && !valorCorrigido.trim()) { setErro('Escreve o valor corrigido antes de guardar.'); return }
    setAGuardar(true); setErro(''); setMensagem('')
    try {
      const token = await obterToken()
      const resposta = await fetch(`${API_URL}/api/documentos/${selecionado.id}/revisoes`, {
        method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ campoIndice: campo.indice, decisao, valorCorrigido: decisao === 'corrigido' ? valorCorrigido : undefined, motivo: motivoFornecido.trim() || undefined }),
      })
      const resultado = await resposta.json()
      if (!resposta.ok || !resultado.sucesso) throw new Error(resultado.mensagem || 'Não foi possível guardar a decisão.')
      setMensagem(resultado.mensagem || 'Decisão registada.'); setCampoAtivo(null); setValorCorrigido(''); setMotivo('')
      await carregarFila()
    } catch (error) { setErro(error instanceof TypeError ? 'Não foi possível contactar a API da LEIA.' : error.message) }
    finally { setAGuardar(false) }
  }

  return <main className="space-y-7 p-4 md:p-8">
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
      <div><div className="flex items-center gap-3"><Files size={28} className="text-blue-600" /><h2 className="text-2xl font-bold tracking-tight text-slate-900">Processos e revisão humana</h2></div><p className="mt-2 max-w-3xl text-sm leading-6 text-slate-500">Revê os campos sinalizados pela análise automática. As decisões ficam registadas no histórico, sem sobrescrever o resultado original da IA.</p></div>
      <button type="button" onClick={carregarFila} disabled={aCarregar || aGuardar} className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"><RefreshCw size={16} className={aCarregar ? 'animate-spin' : ''} /> Atualizar</button>
    </div>
    {erro && <div role="alert" className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"><CircleAlert size={18} className="mt-0.5 shrink-0" /><span>{erro}</span></div>}
    {mensagem && <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">{mensagem}</div>}

    <section className="grid gap-4 sm:grid-cols-3">
      <div className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-sm text-slate-500">Documentos</p><p className="mt-2 text-3xl font-bold text-slate-900">{documentos.length}</p><p className="mt-1 text-xs text-slate-400">Na organização ativa</p></div>
      <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-5"><p className="text-sm text-slate-500">Campos pendentes</p><p className="mt-2 text-3xl font-bold text-amber-700">{totalPendentes}</p><p className="mt-1 text-xs text-slate-400">Aguardam decisão humana</p></div>
      <div className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-sm text-slate-500">Decisões registadas</p><p className="mt-2 text-3xl font-bold text-slate-900">{totalHistorico}</p><p className="mt-1 text-xs text-slate-400">Entradas no histórico</p></div>
    </section>

    {aCarregar ? <div className="flex items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white p-16 text-sm text-slate-500"><LoaderCircle size={20} className="animate-spin" /> A carregar fila de revisão...</div> : <div className="grid items-start gap-6 xl:grid-cols-[330px_minmax(0,1fr)]">
      <aside className="overflow-hidden rounded-2xl border border-slate-200 bg-white"><div className="border-b border-slate-100 p-4"><h3 className="font-bold text-slate-900">Documentos</h3><div className="relative mt-3"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input value={pesquisa} onChange={e => setPesquisa(e.target.value)} placeholder="Pesquisar documento..." className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100" /></div></div>
        <div className="max-h-[620px] overflow-y-auto">{documentosFiltrados.length === 0 ? <p className="p-6 text-center text-sm text-slate-500">Nenhum documento encontrado.</p> : documentosFiltrados.map(doc => <button key={doc.id} type="button" onClick={() => { setDocumentoId(doc.id); setCampoAtivo(null); setErro(''); setMensagem('') }} className={`block w-full border-b border-slate-100 p-4 text-left transition hover:bg-blue-50/60 ${doc.id === documentoId ? 'bg-blue-50' : 'bg-white'}`}><div className="flex items-start gap-3"><FileText size={18} className="mt-0.5 shrink-0 text-blue-600" /><div className="min-w-0 flex-1"><p className="break-words text-sm font-semibold text-slate-800">{doc.nome_arquivo || 'Documento sem nome'}</p><p className="mt-1 text-xs text-slate-400">{formatarData(doc.criado_em)}</p><div className="mt-2 flex flex-wrap gap-2"><span className="rounded-full bg-amber-50 px-2 py-1 text-xs font-medium text-amber-700">{doc.campos_para_revisao?.length || 0} pendentes</span>{doc.historico_revisao?.length > 0 && <span className="rounded-full bg-slate-100 px-2 py-1 text-xs text-slate-600">{doc.historico_revisao.length} decisões</span>}</div></div></div></button>)}</div>
      </aside>

      <section className="min-w-0 space-y-5">{!selecionado ? <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center"><Files size={34} className="mx-auto text-slate-300" /><p className="mt-3 font-semibold text-slate-700">Ainda não existem documentos</p></div> : <>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 md:p-6"><div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start"><div className="min-w-0"><p className="text-xs font-semibold uppercase tracking-wider text-blue-600">Documento selecionado</p><h3 className="mt-2 break-words text-xl font-bold text-slate-900">{selecionado.nome_arquivo}</h3><p className="mt-1 text-sm text-slate-500">{selecionado.tipo_documento} · {formatarData(selecionado.criado_em)}</p></div><span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700"><Eye size={14} /> Autenticidade não verificada</span></div>{selecionado.resumo && <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-slate-600">{selecionado.resumo}</p>}</div>
        <div className="rounded-2xl border border-blue-100 bg-blue-50/40 p-5 md:p-6">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
            <div>
              <h3 className="font-bold text-slate-900">Resultado documental consolidado</h3>
              <p className="mt-1 text-sm text-slate-600">Combina a extração original com as decisões humanas registadas, sem alterar o resultado original da IA.</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={exportarRelatorioPDF} className="inline-flex items-center gap-2 rounded-lg border border-blue-200 bg-white px-3 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-50"><Download size={15} /> PDF</button>
              <button type="button" onClick={exportarRelatorioExcel} className="inline-flex items-center gap-2 rounded-lg border border-emerald-200 bg-white px-3 py-2 text-sm font-semibold text-emerald-700 hover:bg-emerald-50"><Download size={15} /> Excel</button>
              <button type="button" onClick={exportarRelatorioJSON} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"><Download size={15} /> JSON</button>
              <span className={`w-fit rounded-full px-3 py-1 text-xs font-semibold ${selecionado.resultado_validado?.estado === 'revisao_concluida' ? 'bg-emerald-100 text-emerald-800' : selecionado.resultado_validado?.estado === 'pendente_revisao' ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-700'}`}>
                {selecionado.resultado_validado?.estado === 'revisao_concluida' ? 'Revisão concluída' : selecionado.resultado_validado?.estado === 'pendente_revisao' ? 'Revisão pendente' : 'Sem revisão necessária'}
              </span>
            </div>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-white bg-white p-3"><p className="text-xs text-slate-500">Campos pendentes</p><p className="mt-1 text-xl font-bold text-slate-900">{selecionado.resultado_validado?.campos_pendentes ?? selecionado.campos_para_revisao?.length ?? 0}</p></div>
            <div className="rounded-xl border border-white bg-white p-3"><p className="text-xs text-slate-500">Decisões humanas</p><p className="mt-1 text-xl font-bold text-slate-900">{selecionado.resultado_validado?.decisoes_humanas ?? selecionado.historico_revisao?.length ?? 0}</p></div>
            <div className="rounded-xl border border-white bg-white p-3"><p className="text-xs text-slate-500">Divergências registadas</p><p className="mt-1 text-xl font-bold text-slate-900">{selecionado.resultado_validado?.divergencias_registadas ?? 0}</p></div>
          </div>
          {selecionado.resultado_validado?.campos?.length > 0 && <div className="mt-4 space-y-2">
            <h4 className="text-sm font-semibold text-slate-800">Valores consolidados</h4>
            {selecionado.resultado_validado.campos.map((campo, indice) => <div key={`${campo.nome || 'campo'}-${indice}`} className="grid gap-1 rounded-xl border border-white bg-white p-3 sm:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
              <div><p className="text-sm font-medium text-slate-800">{campo.nome || `Campo ${indice + 1}`}</p><p className="mt-1 text-xs text-slate-500">{campo.estado_validacao === 'corrigido' ? 'Corrigido por revisor' : campo.estado_validacao === 'confirmado' ? 'Confirmado por revisor' : campo.estado_validacao === 'rejeitado' ? 'Valor rejeitado' : campo.estado_validacao === 'pendente_revisao' ? 'A aguardar revisão' : 'Sem revisão necessária'}</p></div>
              <div className="break-words text-sm text-slate-700">{campo.estado_validacao === 'rejeitado' ? <span className="font-medium text-rose-700">Valor rejeitado — não utilizar</span> : campo.estado_validacao === 'pendente_revisao' ? <span className="text-amber-700">Pendente: {campo.valor_original || 'sem valor extraído'}</span> : <><span className="font-medium">{campo.valor_validado || 'Sem valor disponível'}</span>{campo.estado_validacao === 'corrigido' && <p className="mt-1 text-xs text-slate-500">Original da IA: {campo.valor_original || 'Sem valor'}</p>}</>}</div>
            </div>)}
          </div>}
          <p className="mt-4 text-xs leading-5 text-slate-500">A conclusão da revisão não comprova a autenticidade do documento. A autenticidade permanece não verificada até existir uma verificação independente adequada.</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 md:p-6"><div className="flex items-center gap-2"><AlertTriangle size={19} className="text-amber-600" /><h3 className="font-bold text-slate-900">Campos que precisam de revisão</h3></div>
          {selecionado.campos_para_revisao?.length ? <div className="mt-4 space-y-4">{selecionado.campos_para_revisao.map(campo => <article key={campo.indice} className="rounded-xl border border-amber-200 bg-amber-50/30 p-4"><div className="flex flex-col justify-between gap-2 sm:flex-row"><h4 className="font-semibold text-slate-900">{campo.nome}</h4><span className="text-xs text-slate-500">Confiança: {campo.confianca || 'Não indicada'}</span></div><p className="mt-2 break-words text-sm text-slate-700"><strong>Valor extraído:</strong> {campo.valor || 'Sem valor identificado'}</p>{campo.evidencia && <blockquote className="mt-3 border-l-2 border-blue-300 pl-3 text-sm italic text-slate-600">{campo.evidencia}</blockquote>}{campo.pagina_origem != null && <p className="mt-2 text-xs text-slate-500">Página: {campo.pagina_origem}</p>}{campo.motivos?.length > 0 && <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-amber-800">{campo.motivos.map((item, i) => <li key={i}>{item}</li>)}</ul>}
            {campoAtivo === campo.indice ? <div className="mt-4 space-y-3 rounded-xl border border-blue-100 bg-white p-4"><label className="block text-sm font-medium text-slate-700">Valor corrigido</label><input value={valorCorrigido} onChange={e => setValorCorrigido(e.target.value)} maxLength={2000} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100" /><label className="block text-sm font-medium text-slate-700">Nota da revisão (opcional)</label><textarea value={motivo} onChange={e => setMotivo(e.target.value)} maxLength={2000} rows={2} placeholder="Explica brevemente a decisão..." className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100" /><div className="flex flex-wrap gap-2"><button type="button" disabled={aGuardar} onClick={() => registarDecisao(campo, 'corrigido')} className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-3 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"><Pencil size={15} /> Guardar correção</button><button type="button" disabled={aGuardar} onClick={() => { setCampoAtivo(null); setValorCorrigido(''); setMotivo('') }} className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50">Cancelar</button></div></div> : <div className="mt-4 flex flex-wrap gap-2"><button type="button" disabled={aGuardar} onClick={() => registarDecisao(campo, 'confirmado', '')} className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"><Check size={15} /> Confirmar valor</button><button type="button" disabled={aGuardar} onClick={() => { setCampoAtivo(campo.indice); setValorCorrigido(campo.valor || ''); setMotivo(''); setErro('') }} className="inline-flex items-center gap-2 rounded-lg border border-blue-200 bg-white px-3 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-50"><Pencil size={15} /> Corrigir</button><button type="button" disabled={aGuardar} onClick={() => { const nota = window.prompt('Indica o motivo da rejeição (opcional):') || ''; registarDecisao(campo, 'rejeitado', nota) }} className="inline-flex items-center gap-2 rounded-lg border border-rose-200 bg-white px-3 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-50"><XCircle size={15} /> Rejeitar valor</button></div>}</article>)}</div> : <div className="mt-4 rounded-xl border border-emerald-100 bg-emerald-50 p-5"><div className="flex items-center gap-2 text-emerald-800"><CheckCircle2 size={19} /><p className="font-semibold">Não há campos pendentes de revisão.</p></div><p className="mt-1 text-sm text-emerald-700">Isto não comprova a autenticidade do documento; indica apenas que não existem campos sinalizados sem decisão registada.</p></div>}
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 md:p-6"><div className="flex items-center gap-2"><History size={19} className="text-slate-500" /><h3 className="font-bold text-slate-900">Histórico de revisão</h3></div>{selecionado.historico_revisao?.length ? <div className="mt-4 space-y-3">{selecionado.historico_revisao.map(item => <article key={item.id} className="rounded-xl border border-slate-100 p-4"><div className="flex flex-col justify-between gap-2 sm:flex-row"><p className="font-semibold text-slate-800">{item.campo_nome}</p><span className={`w-fit rounded-full px-2.5 py-1 text-xs font-semibold ${decisaoEstilo[item.decisao] || 'bg-slate-100 text-slate-600'}`}>{decisaoLabel[item.decisao] || item.decisao}</span></div><p className="mt-2 text-sm text-slate-600"><strong>Original:</strong> {item.valor_original || 'Sem valor'}</p>{item.decisao !== 'rejeitado' && <p className="mt-1 break-words text-sm text-slate-600"><strong>Valor final:</strong> {item.valor_final || 'Sem valor'}</p>}{item.motivo && <p className="mt-2 text-sm text-slate-500">Nota: {item.motivo}</p>}<p className="mt-2 text-xs text-slate-400">{formatarData(item.criado_em)} · Revisor: {item.revisor_id}</p></article>)}</div> : <p className="mt-3 text-sm text-slate-500">Ainda não existem decisões humanas para este documento.</p>}</div>
      </>}</section>
    </div>}
    <p className="text-xs leading-5 text-slate-400">A LEIA preserva o resultado original da IA. As decisões humanas são guardadas separadamente para manter o histórico de auditoria.</p>
  </main>
}
