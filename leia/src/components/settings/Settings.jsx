
import { useCallback, useEffect, useState } from 'react'
import {
  UserRound,
  Mail,
  CalendarDays,
  ShieldCheck,
  LogOut,
  RefreshCw,
  CircleAlert,
  CheckCircle2,
  SlidersHorizontal,
} from 'lucide-react'

import { supabase } from '../../lib/supabase'

const NIVEIS_REVISAO = [
  {
    valor: 'alta',
    titulo: 'Alta',
    descricao: 'Revisão mais rigorosa: confiança média ou baixa.',
  },
  {
    valor: 'media',
    titulo: 'Média',
    descricao: 'Equilíbrio entre revisão e automatização.',
  },
  {
    valor: 'baixa',
    titulo: 'Baixa',
    descricao: 'Revisão principalmente para confiança baixa.',
  },
]

export default function Settings() {
  const [utilizador, setUtilizador] = useState(null)
  const [nivelRevisao, setNivelRevisao] = useState('media')
  const [nivelOriginal, setNivelOriginal] = useState('media')
  const [aCarregar, setACarregar] = useState(true)
  const [aGuardar, setAGuardar] = useState(false)
  const [aTerminarSessao, setATerminarSessao] = useState(false)
  const [erro, setErro] = useState('')
  const [mensagem, setMensagem] = useState('')

  const carregarDados = useCallback(async () => {
    setACarregar(true)
    setErro('')
    setMensagem('')

    try {
      const { data: authData, error: authError } =
        await supabase.auth.getUser()

      if (authError) throw authError

      if (!authData.user) {
        setUtilizador(null)
        setErro('Não foi encontrada uma sessão autenticada.')
        return
      }

      setUtilizador(authData.user)

      const { data, error: preferenciaError } = await supabase
        .from('preferencias_leia')
        .select('nivel_revisao')
        .eq('user_id', authData.user.id)
        .maybeSingle()

      if (preferenciaError) throw preferenciaError

      const nivel = data?.nivel_revisao || 'media'

      setNivelRevisao(nivel)
      setNivelOriginal(nivel)
    } catch (error) {
      console.error('Erro ao carregar configurações:', error)
      setErro(
        'Não foi possível carregar os dados ou as preferências. Verifica a ligação ao Supabase.',
      )
    } finally {
      setACarregar(false)
    }
  }, [])

  useEffect(() => {
    carregarDados()
  }, [carregarDados])

  async function guardarPreferencias() {
    if (!utilizador || aGuardar) return

    setAGuardar(true)
    setErro('')
    setMensagem('')

    try {
      const { error } = await supabase
        .from('preferencias_leia')
        .upsert(
          {
            user_id: utilizador.id,
            nivel_revisao: nivelRevisao,
            atualizado_em: new Date().toISOString(),
          },
          { onConflict: 'user_id' },
        )

      if (error) throw error

      setNivelOriginal(nivelRevisao)
      setMensagem('Preferências guardadas com sucesso.')
    } catch (error) {
      console.error('Erro ao guardar preferências:', error)
      setErro(
        'Não foi possível guardar as preferências. Verifica as permissões da tabela no Supabase.',
      )
    } finally {
      setAGuardar(false)
    }
  }

  async function terminarSessao() {
    setATerminarSessao(true)
    setErro('')

    const { error } = await supabase.auth.signOut()

    if (error) {
      setErro('Não foi possível terminar a sessão. Tenta novamente.')
      setATerminarSessao(false)
    }
  }

  function formatarData(data) {
    if (!data) return 'Não disponível'

    return new Date(data).toLocaleDateString('pt-PT', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    })
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Configurações
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          Gere a tua conta e define as preferências de revisão documental.
        </p>
      </div>

      {erro && (
        <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <CircleAlert size={20} className="mt-0.5 shrink-0" />
          <p>{erro}</p>
        </div>
      )}

      {mensagem && (
        <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
          <CheckCircle2 size={20} />
          <p>{mensagem}</p>
        </div>
      )}

      {aCarregar ? (
        <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-8 text-sm text-slate-500">
          <RefreshCw size={18} className="animate-spin" />
          A carregar configurações...
        </div>
      ) : (
        <>
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <div className="flex items-center gap-3 border-b border-slate-100 px-6 py-5">
              <div className="rounded-xl bg-blue-50 p-3 text-blue-700">
                <SlidersHorizontal size={22} />
              </div>

              <div>
                <h2 className="font-semibold text-slate-900">
                  Preferências de análise
                </h2>
                <p className="text-sm text-slate-500">
                  Define o rigor pretendido na revisão dos campos extraídos.
                </p>
              </div>
            </div>

            <div className="space-y-5 p-6">
              <div>
                <h3 className="font-medium text-slate-900">
                  Nível de revisão
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Esta preferência será aplicada pelo backend no próximo passo.
                </p>
              </div>

              <div className="grid gap-3 md:grid-cols-3">
                {NIVEIS_REVISAO.map((nivel) => (
                  <button
                    key={nivel.valor}
                    type="button"
                    onClick={() => {
                      setNivelRevisao(nivel.valor)
                      setMensagem('')
                    }}
                    className={`rounded-xl border p-4 text-left transition ${
                      nivelRevisao === nivel.valor
                        ? 'border-blue-600 bg-blue-50 ring-1 ring-blue-600'
                        : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-900">
                        {nivel.titulo}
                      </span>
                      {nivelRevisao === nivel.valor && (
                        <CheckCircle2
                          size={18}
                          className="text-blue-600"
                        />
                      )}
                    </span>

                    <span className="mt-2 block text-sm leading-5 text-slate-500">
                      {nivel.descricao}
                    </span>
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-5">
                <p className="text-sm text-slate-500">
                  A preferência fica associada à tua conta.
                </p>

                <button
                  type="button"
                  onClick={guardarPreferencias}
                  disabled={
                    !utilizador ||
                    aGuardar ||
                    nivelRevisao === nivelOriginal
                  }
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {aGuardar && (
                    <RefreshCw size={16} className="animate-spin" />
                  )}
                  {aGuardar ? 'A guardar...' : 'Guardar preferências'}
                </button>
              </div>
            </div>
          </section>

          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <div className="flex items-center gap-3 border-b border-slate-100 px-6 py-5">
              <div className="rounded-xl bg-indigo-50 p-3 text-indigo-700">
                <UserRound size={22} />
              </div>

              <div>
                <h2 className="font-semibold text-slate-900">
                  Conta e perfil
                </h2>
                <p className="text-sm text-slate-500">
                  Informações da conta autenticada.
                </p>
              </div>
            </div>

            {utilizador ? (
              <div className="space-y-6 p-6">
                <div className="flex items-center gap-4">
                  <div className="flex h-14 w-14 items-center justify-center rounded-full bg-blue-100 text-xl font-bold text-blue-700">
                    {(utilizador.email?.[0] || 'U').toUpperCase()}
                  </div>

                  <div>
                    <p className="font-semibold text-slate-900">
                      {utilizador.user_metadata?.full_name ||
                        utilizador.user_metadata?.name ||
                        'Utilizador LEIA'}
                    </p>
                    <p className="text-sm text-slate-500">
                      Conta autenticada
                    </p>
                  </div>
                </div>

                <div className="grid gap-5 md:grid-cols-2">
                  <div className="rounded-xl bg-slate-50 p-4">
                    <div className="mb-3 flex items-center gap-2 text-slate-500">
                      <Mail size={18} />
                      <span className="text-sm">Email</span>
                    </div>
                    <p className="break-all font-medium text-slate-900">
                      {utilizador.email || 'Não disponível'}
                    </p>
                  </div>

                  <div className="rounded-xl bg-slate-50 p-4">
                    <div className="mb-3 flex items-center gap-2 text-slate-500">
                      <CalendarDays size={18} />
                      <span className="text-sm">Conta criada em</span>
                    </div>
                    <p className="font-medium text-slate-900">
                      {formatarData(utilizador.created_at)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-5">
                  <p className="text-sm text-slate-500">
                    Dados obtidos através do Supabase Auth.
                  </p>

                  <button
                    type="button"
                    onClick={carregarDados}
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                  >
                    <RefreshCw size={16} />
                    Atualizar dados
                  </button>
                </div>
              </div>
            ) : (
              <p className="p-6 text-sm text-slate-600">
                Não foi possível obter uma conta autenticada.
              </p>
            )}
          </section>

          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <div className="flex items-center gap-3 border-b border-slate-100 px-6 py-5">
              <div className="rounded-xl bg-emerald-50 p-3 text-emerald-700">
                <ShieldCheck size={22} />
              </div>

              <div>
                <h2 className="font-semibold text-slate-900">
                  Segurança e sessão
                </h2>
                <p className="text-sm text-slate-500">
                  Gere o acesso à tua conta.
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-medium text-slate-900">
                  Terminar sessão
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  Fecha a sessão atual e regressa ao ecrã de autenticação.
                </p>
              </div>

              <button
                type="button"
                onClick={terminarSessao}
                disabled={aTerminarSessao || !utilizador}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-red-200 px-4 py-2.5 text-sm font-medium text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {aTerminarSessao ? (
                  <RefreshCw size={17} className="animate-spin" />
                ) : (
                  <LogOut size={17} />
                )}
                {aTerminarSessao ? 'A terminar...' : 'Terminar sessão'}
              </button>
            </div>
          </section>
        </>
      )}

      <p className="text-xs text-slate-400">
        LEIA — Linguistic Evaluation &amp; Intelligent Analysis
      </p>
    </div>
  )
}
