import { useState } from 'react'
import { ShieldCheck, Building2, Send, CircleAlert, CheckCircle2 } from 'lucide-react'

export default function PedidoAcesso() {
  const [formulario, setFormulario] = useState({
    nome_organizacao: '',
    nome_responsavel: '',
    email_contacto: '',
    setor_atividade: '',
  })

  const [aEnviar, setAEnviar] = useState(false)
  const [erro, setErro] = useState('')
  const [sucesso, setSucesso] = useState('')

  function atualizarCampo(event) {
    setFormulario({
      ...formulario,
      [event.target.name]: event.target.value,
    })
  }

  async function submeterPedido(event) {
    event.preventDefault()
    setErro('')
    setSucesso('')
    setAEnviar(true)

    try {
      const resposta = await fetch('http://localhost:3000/api/pedidos-acesso', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formulario),
      })

      const resultado = await resposta.json()

      if (!resposta.ok) {
        throw new Error(
          resultado.mensagem || 'Não foi possível submeter o pedido.',
        )
      }

      setSucesso(
        'O teu pedido foi submetido com sucesso. A equipa da LEIA irá analisar a solicitação.',
      )

      setFormulario({
        nome_organizacao: '',
        nome_responsavel: '',
        email_contacto: '',
        setor_atividade: '',
      })
    } catch (error) {
      console.error('Erro ao submeter pedido:', error)

      setErro(
        error.message ||
          'Não foi possível contactar o servidor. Tenta novamente.',
      )
    } finally {
      setAEnviar(false)
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
      <div className="w-full max-w-2xl">
        <div className="mb-8 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-lg shadow-blue-600/20">
            <ShieldCheck size={32} />
          </div>

          <h1 className="mt-5 text-3xl font-bold tracking-tight text-slate-900">
            Solicitar acesso à LEIA
          </h1>

          <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-slate-500">
            A LEIA ajuda as organizações a analisar e verificar documentos
            de forma inteligente. Preenche o formulário para solicitar acesso
            à plataforma.
          </p>
        </div>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-6 flex items-center gap-3">
            <Building2 className="text-blue-600" size={22} />

            <div>
              <h2 className="font-semibold text-slate-900">
                Dados da organização
              </h2>
              <p className="text-sm text-slate-500">
                Os campos com * são obrigatórios.
              </p>
            </div>
          </div>

          {erro && (
            <div className="mb-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              <CircleAlert size={20} className="shrink-0" />
              <p>{erro}</p>
            </div>
          )}

          {sucesso && (
            <div className="mb-5 flex items-start gap-3 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800">
              <CheckCircle2 size={20} className="shrink-0" />
              <p>{sucesso}</p>
            </div>
          )}

          <form onSubmit={submeterPedido} className="space-y-5">
            <div>
              <label
                htmlFor="nome_organizacao"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Nome da organização *
              </label>

              <input
                id="nome_organizacao"
                name="nome_organizacao"
                value={formulario.nome_organizacao}
                onChange={atualizarCampo}
                required
                maxLength={200}
                autoComplete="organization"
                placeholder="Ex.: Empresa ABC"
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
              />
            </div>

            <div>
              <label
                htmlFor="nome_responsavel"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Nome do responsável *
              </label>

              <input
                id="nome_responsavel"
                name="nome_responsavel"
                value={formulario.nome_responsavel}
                onChange={atualizarCampo}
                required
                maxLength={200}
                autoComplete="name"
                placeholder="Nome completo"
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
              />
            </div>

            <div>
              <label
                htmlFor="email_contacto"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Email de contacto *
              </label>

              <input
                id="email_contacto"
                name="email_contacto"
                type="email"
                value={formulario.email_contacto}
                onChange={atualizarCampo}
                required
                maxLength={254}
                autoComplete="email"
                placeholder="nome@empresa.com"
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
              />
            </div>

            <div>
              <label
                htmlFor="setor_atividade"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Setor de atividade
              </label>

              <select
                id="setor_atividade"
                name="setor_atividade"
                value={formulario.setor_atividade}
                onChange={atualizarCampo}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
              >
                <option value="">Seleciona um setor</option>
                <option value="Banca e serviços financeiros">Banca e serviços financeiros</option>
                <option value="Seguros">Seguros</option>
                <option value="Apostas e jogos">Apostas e jogos</option>
                <option value="Saúde">Saúde</option>
                <option value="Educação">Educação</option>
                <option value="Tecnologia">Tecnologia</option>
                <option value="Comércio">Comércio</option>
                <option value="Administração pública">Administração pública</option>
                <option value="Outro">Outro</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={aEnviar}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Send size={18} />
              {aEnviar ? 'A submeter pedido...' : 'Solicitar acesso'}
            </button>
          </form>

          <p className="mt-5 text-center text-xs leading-5 text-slate-400">
            A submissão deste formulário não garante acesso imediato.
            Cada pedido será analisado pela equipa da LEIA.
          </p>
        </section>

        <p className="mt-6 text-center text-xs text-slate-400">
          LEIA · Linguistic Evaluation &amp; Intelligent Analysis
        </p>
      </div>
    </main>
  )
}