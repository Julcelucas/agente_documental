import { useEffect, useState } from 'react'
import {
  LockKeyhole,
  ShieldCheck,
  CircleAlert,
  CheckCircle2,
} from 'lucide-react'
import { supabase } from '../lib/supabase'

export default function AceitarConvite() {
  const [aVerificar, setAVerificar] = useState(true)
  const [sessaoValida, setSessaoValida] = useState(false)
  const [palavraPasse, setPalavraPasse] = useState('')
  const [confirmacao, setConfirmacao] = useState('')
  const [aGuardar, setAGuardar] = useState(false)
  const [erro, setErro] = useState('')
  const [sucesso, setSucesso] = useState('')

  useEffect(() => {
    let ativo = true

    async function verificarConvite() {
      try {
        const { data, error } = await supabase.auth.getSession()

        if (!ativo) return

        if (error || !data.session) {
          setErro(
            'Não foi possível validar o convite. Abre novamente o link recebido por email.',
          )
          setSessaoValida(false)
        } else {
          setSessaoValida(true)
        }
      } catch {
        if (!ativo) return

        setErro(
          'Ocorreu um erro ao validar o convite. Abre novamente o link recebido por email.',
        )
        setSessaoValida(false)
      } finally {
        if (ativo) setAVerificar(false)
      }
    }

    verificarConvite()

    return () => {
      ativo = false
    }
  }, [])

  async function definirPalavraPasse(event) {
    event.preventDefault()
    setErro('')
    setSucesso('')

    if (palavraPasse.length < 8) {
      setErro('A palavra-passe deve ter pelo menos 8 caracteres.')
      return
    }

    if (palavraPasse !== confirmacao) {
      setErro('As palavras-passe não coincidem.')
      return
    }

    setAGuardar(true)

    let palavraPasseAtualizada = false

    try {
      // 1. Definir a palavra-passe da conta.
      const { error: erroPalavraPasse } =
        await supabase.auth.updateUser({
          password: palavraPasse,
        })

      if (erroPalavraPasse) {
        throw erroPalavraPasse
      }

      palavraPasseAtualizada = true

      // 2. Obter o token da sessão autenticada.
      const { data: sessaoData, error: erroSessao } =
        await supabase.auth.getSession()

      if (erroSessao) throw erroSessao

      const token = sessaoData.session?.access_token

      if (!token) {
        throw new Error(
          'A palavra-passe foi definida, mas não foi possível validar a sessão. Inicia sessão novamente.',
        )
      }

      // 3. Pedir ao backend para activar a adesão à organização.
      const resposta = await fetch(
        'http://localhost:3000/api/organizacao/aceitar-convite',
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      )

      let resultado

      try {
        resultado = await resposta.json()
      } catch {
        resultado = {}
      }

      if (!resposta.ok) {
        throw new Error(
          resultado.mensagem ||
            'Não foi possível activar o acesso à organização.',
        )
      }

      // 4. Confirmar a conclusão.
      setSucesso(
        resultado.mensagem ||
          'Convite aceite com sucesso. O acesso à organização está activo.',
      )

      setPalavraPasse('')
      setConfirmacao('')

      window.setTimeout(() => {
        window.location.href = '/'
      }, 1800)
    } catch (error) {
      if (palavraPasseAtualizada) {
        setErro(
          `A palavra-passe foi definida, mas não foi possível concluir a activação do convite. ${error.message || 'Tenta iniciar sessão novamente ou contacta o administrador da LEIA.'}`,
        )
      } else {
        setErro(
          error.message ||
            'Não foi possível definir a palavra-passe. Tenta novamente.',
        )
      }
    } finally {
      setAGuardar(false)
    }
  }

  if (aVerificar) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <p className="text-sm text-slate-600">
          A validar o convite...
        </p>
      </main>
    )
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
      <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="mb-6 flex justify-center">
          <div className="rounded-2xl bg-blue-50 p-4 text-blue-700">
            <ShieldCheck size={32} />
          </div>
        </div>

        <h1 className="text-center text-2xl font-bold text-slate-900">
          Aceitar convite da LEIA
        </h1>

        <p className="mt-2 text-center text-sm leading-6 text-slate-500">
          Define uma palavra-passe para concluir a configuração da tua conta.
        </p>

        {erro && (
          <div
            role="alert"
            className="mt-6 flex gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >
            <CircleAlert size={20} className="shrink-0" />
            <p>{erro}</p>
          </div>
        )}

        {sucesso && (
          <div
            role="status"
            className="mt-6 flex gap-3 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800"
          >
            <CheckCircle2 size={20} className="shrink-0" />
            <p>{sucesso}</p>
          </div>
        )}

        {!sessaoValida ? (
          <div className="mt-6 text-center">
            <p className="text-sm text-slate-600">
              É necessário abrir um convite válido para continuar.
            </p>

            <button
              type="button"
              onClick={() => {
                window.location.href = '/'
              }}
              className="mt-5 rounded-lg bg-blue-700 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-800"
            >
              Voltar ao início de sessão
            </button>
          </div>
        ) : (
          <form
            onSubmit={definirPalavraPasse}
            className="mt-6 space-y-5"
          >
            <div>
              <label
                htmlFor="palavraPasse"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Nova palavra-passe
              </label>

              <div className="relative">
                <LockKeyhole
                  size={18}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  id="palavraPasse"
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  required
                  value={palavraPasse}
                  onChange={(event) =>
                    setPalavraPasse(event.target.value)
                  }
                  className="w-full rounded-xl border border-slate-300 py-3 pl-10 pr-4 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                  placeholder="Pelo menos 8 caracteres"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="confirmacao"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Confirmar palavra-passe
              </label>

              <input
                id="confirmacao"
                type="password"
                autoComplete="new-password"
                minLength={8}
                required
                value={confirmacao}
                onChange={(event) =>
                  setConfirmacao(event.target.value)
                }
                className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                placeholder="Repete a palavra-passe"
              />
            </div>

            <button
              type="submit"
              disabled={aGuardar}
              className="w-full rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {aGuardar
                ? 'A configurar conta...'
                : 'Definir palavra-passe'}
            </button>
          </form>
        )}
      </section>
    </main>
  )
}