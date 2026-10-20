import { useCallback, useEffect, useState } from 'react'
import {
  ShieldCheck,
  RefreshCw,
  CircleAlert,
  ClipboardList,
  CheckCircle2,
  XCircle,
} from 'lucide-react'
import { supabase } from '../../lib/supabase'

export default function AdminLEIA() {
  const [pedidos, setPedidos] = useState([])
  const [aCarregar, setACarregar] = useState(true)
  const [pedidoEmProcessamento, setPedidoEmProcessamento] = useState(null)
  const [erro, setErro] = useState('')
  const [mensagem, setMensagem] = useState('')

  const carregarPedidos = useCallback(async () => {
    setACarregar(true)
    setErro('')

    try {
      const { data: sessaoData, error: sessaoError } =
        await supabase.auth.getSession()

      if (sessaoError) throw sessaoError

      const token = sessaoData.session?.access_token

      if (!token) {
        throw new Error('A sessão expirou. Inicia sessão novamente.')
      }

      const resposta = await fetch(
        'http://localhost:3000/api/gestor/pedidos-acesso',
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      )

      const resultado = await resposta.json()

      if (!resposta.ok) {
        throw new Error(
          resultado.mensagem || 'Não foi possível carregar os pedidos.',
        )
      }

      setPedidos(resultado.pedidos || [])
    } catch (error) {
      console.error('Erro ao carregar pedidos de acesso:', error)
      setErro(
        error.message || 'Não foi possível carregar os pedidos de acesso.',
      )
    } finally {
      setACarregar(false)
    }
  }, [])

  useEffect(() => {
    carregarPedidos()
  }, [carregarPedidos])

  async function decidirPedido(pedido, decisao) {
    const acao = decisao === 'aprovar' ? 'aprovar' : 'recusar'
    const verbo = decisao === 'aprovar' ? 'aprovar' : 'recusar'

    const confirmado = window.confirm(
      `Tens a certeza de que pretendes ${verbo} o pedido de "${pedido.nome_organizacao}"?`,
    )

    if (!confirmado) return

    setPedidoEmProcessamento(pedido.id)
    setErro('')
    setMensagem('')

    try {
      const { data: sessaoData, error: sessaoError } =
        await supabase.auth.getSession()

      if (sessaoError) throw sessaoError

      const token = sessaoData.session?.access_token

      if (!token) {
        throw new Error('A sessão expirou. Inicia sessão novamente.')
      }

      const resposta = await fetch(
        `http://localhost:3000/api/gestor/pedidos-acesso/${pedido.id}/decisao`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ decisao: acao }),
        },
      )

      const resultado = await resposta.json()

      if (!resposta.ok) {
        throw new Error(
          resultado.mensagem || 'Não foi possível processar o pedido.',
        )
      }

      setMensagem(resultado.mensagem || 'Decisão registada com sucesso.')
      await carregarPedidos()
    } catch (error) {
      console.error('Erro ao processar pedido:', error)
      setErro(
        error.message || 'Ocorreu um erro ao processar o pedido.',
      )
    } finally {
      setPedidoEmProcessamento(null)
    }
  }

  function estadoFormatado(estado) {
    const estados = {
      pendente: 'Pendente',
      aprovado: 'Aprovado',
      recusado: 'Recusado',
    }

    return estados[estado] || estado
  }

  function estiloEstado(estado) {
    const estilos = {
      pendente: 'bg-amber-50 text-amber-700',
      aprovado: 'bg-green-50 text-green-700',
      recusado: 'bg-red-50 text-red-700',
    }

    return estilos[estado] || 'bg-slate-100 text-slate-700'
  }

  return (
    <main className="space-y-8 p-6 md:p-8">
      <header>
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-blue-50 p-3 text-blue-700">
            <ShieldCheck size={24} />
          </div>

          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Administração da LEIA
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Analisa os pedidos de acesso e gere as decisões das organizações.
            </p>
          </div>
        </div>
      </header>

      {erro && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          <CircleAlert size={20} className="shrink-0" />
          <p>{erro}</p>
        </div>
      )}

      {mensagem && (
        <div className="flex items-start gap-3 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800">
          <CheckCircle2 size={20} className="shrink-0" />
          <p>{mensagem}</p>
        </div>
      )}

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 p-6">
          <div className="flex items-center gap-3">
            <ClipboardList size={22} className="text-blue-600" />
            <div>
              <h2 className="font-semibold text-slate-900">
                Pedidos de acesso
              </h2>
              <p className="text-sm text-slate-500">
                {pedidos.length} pedido(s) encontrado(s)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={carregarPedidos}
            disabled={aCarregar || pedidoEmProcessamento !== null}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={aCarregar ? 'animate-spin' : ''}
            />
            Atualizar
          </button>
        </div>

        {aCarregar ? (
          <p className="p-6 text-sm text-slate-500">
            A carregar pedidos...
          </p>
        ) : pedidos.length === 0 ? (
          <div className="p-10 text-center">
            <ClipboardList
              size={32}
              className="mx-auto text-slate-300"
            />
            <p className="mt-3 font-medium text-slate-700">
              Ainda não existem pedidos de acesso.
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Quando forem submetidos, aparecerão aqui.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="px-6 py-3 font-medium">Organização</th>
                  <th className="px-6 py-3 font-medium">Responsável</th>
                  <th className="px-6 py-3 font-medium">Email</th>
                  <th className="px-6 py-3 font-medium">Setor</th>
                  <th className="px-6 py-3 font-medium">Estado</th>
                  <th className="px-6 py-3 font-medium">Data</th>
                  <th className="px-6 py-3 font-medium">Ações</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {pedidos.map((pedido) => {
                  const aProcessar = pedidoEmProcessamento === pedido.id

                  return (
                    <tr key={pedido.id}>
                      <td className="px-6 py-4 font-medium text-slate-900">
                        {pedido.nome_organizacao}
                      </td>
                      <td className="px-6 py-4 text-slate-700">
                        {pedido.nome_responsavel}
                      </td>
                      <td className="px-6 py-4 text-slate-700">
                        {pedido.email_contacto}
                      </td>
                      <td className="px-6 py-4 text-slate-700">
                        {pedido.setor_atividade || 'Não indicado'}
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-medium ${estiloEstado(pedido.estado)}`}
                        >
                          {estadoFormatado(pedido.estado)}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-6 py-4 text-slate-500">
                        {pedido.criado_em
                          ? new Date(pedido.criado_em).toLocaleDateString(
                              'pt-PT',
                            )
                          : 'Não disponível'}
                      </td>
                      <td className="px-6 py-4">
                        {pedido.estado === 'pendente' ? (
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => decidirPedido(pedido, 'aprovar')}
                              disabled={aProcessar || pedidoEmProcessamento !== null}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-green-600 px-3 py-2 text-xs font-semibold text-white hover:bg-green-700 disabled:opacity-50"
                            >
                              <CheckCircle2 size={14} />
                              {aProcessar ? 'A processar...' : 'Aprovar'}
                            </button>

                            <button
                              type="button"
                              onClick={() => decidirPedido(pedido, 'recusar')}
                              disabled={aProcessar || pedidoEmProcessamento !== null}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                            >
                              <XCircle size={14} />
                              Recusar
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">
                            Decisão registada
                          </span>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  )
}