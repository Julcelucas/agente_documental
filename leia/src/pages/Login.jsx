import { useState } from 'react'
import { supabase } from '../lib/supabase'

export default function Login({ onLoginSuccess }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleLogin(event) {
    event.preventDefault()
    setError('')
    setLoading(true)

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      })

      if (error) {
        setError('E-mail ou palavra-passe incorretos.')
        return
      }

      onLoginSuccess(data.session)
    } catch {
      setError('Não foi possível iniciar sessão. Tente novamente.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="min-h-screen bg-[#F5F4EF] text-[#292D27]">
      <div className="mx-auto flex min-h-screen w-full max-w-7xl flex-col px-6 py-8 sm:px-10 lg:px-16">
        <header className="flex items-center justify-between border-b border-[#DEDED5] pb-6">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight">
              LEIA
            </h1>
            <p className="mt-1 text-[10px] font-medium uppercase tracking-[0.22em] text-[#77796F]">
              Linguistic Evaluation &amp; Intelligent Analysis
            </p>
          </div>

          <span className="hidden text-xs tracking-wide text-[#77796F] sm:block">
            PLATAFORMA DOCUMENTAL
          </span>
        </header>

        <section className="grid flex-1 items-center gap-12 py-12 lg:grid-cols-2 lg:gap-24">
          <div className="max-w-lg">
            <p className="mb-5 text-xs font-semibold uppercase tracking-[0.18em] text-[#69735D]">
              Acesso reservado
            </p>

            <h2 className="max-w-md text-4xl font-medium leading-tight tracking-tight sm:text-5xl">
              Informação organizada.
              <span className="mt-2 block text-[#68735A]">
                Análise rigorosa.
              </span>
            </h2>

            <p className="mt-6 max-w-md text-base leading-7 text-[#696B63]">
              Um ambiente de trabalho dedicado à gestão, consulta e análise
              de documentos, com acesso reservado a utilizadores autorizados.
            </p>

            <div className="mt-10 hidden border-t border-[#DEDED5] pt-5 sm:block">
              <p className="text-sm text-[#77796F]">
                Segurança · Organização · Controlo documental
              </p>
            </div>
          </div>

          <div className="mx-auto w-full max-w-md lg:mx-0 lg:ml-auto">
            <div className="border border-[#E2E1D9] bg-white p-6 shadow-sm sm:p-9">
              <div className="mb-8">
                <h3 className="text-2xl font-semibold tracking-tight">
                  Iniciar sessão
                </h3>
                <p className="mt-2 text-sm leading-6 text-[#77796F]">
                  Introduza as suas credenciais para continuar.
                </p>
              </div>

              <form onSubmit={handleLogin} className="space-y-6">
                <div>
                  <label
                    htmlFor="email"
                    className="mb-2 block text-sm font-medium text-[#45483F]"
                  >
                    E-mail profissional
                  </label>

                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="nome@empresa.com"
                    className="w-full border border-[#D9D9D1] bg-white px-4 py-3 text-sm text-[#292D27] outline-none transition placeholder:text-[#A0A096] focus:border-[#69735D] focus:ring-1 focus:ring-[#69735D]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="password"
                    className="mb-2 block text-sm font-medium text-[#45483F]"
                  >
                    Palavra-passe
                  </label>

                  <input
                    id="password"
                    type="password"
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Introduza a sua palavra-passe"
                    className="w-full border border-[#D9D9D1] bg-white px-4 py-3 text-sm text-[#292D27] outline-none transition placeholder:text-[#A0A096] focus:border-[#69735D] focus:ring-1 focus:ring-[#69735D]"
                  />
                </div>

                {error && (
                  <p
                    role="alert"
                    className="border border-[#E8C9C5] bg-[#FCF3F1] px-4 py-3 text-sm text-[#9B3D32]"
                  >
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-[#59664C] px-4 py-3.5 text-sm font-medium text-white transition hover:bg-[#46523B] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading ? 'A verificar credenciais...' : 'Entrar'}
                </button>
              </form>

              <div className="mt-7 border-t border-[#E8E7E0] pt-5">
                <p className="text-center text-xs leading-5 text-[#898A81]">
                  Acesso exclusivo a utilizadores autorizados.
                </p>

                <div className="mt-5 text-center">
                  <p className="text-sm text-[#696B63]">
                    A sua organização ainda não tem acesso?
                  </p>

                  <a
                    href="/solicitar-acesso"
                    className="mt-2 inline-flex items-center justify-center text-sm font-semibold text-[#59664C] underline decoration-[#A8B09D] underline-offset-4 transition hover:text-[#46523B]"
                  >
                    Solicitar acesso à LEIA
                  </a>
                </div>
              </div>
            </div>

            <p className="mt-4 text-center text-xs text-[#898A81]">
              LEIA — Sistema de análise documental
            </p>
          </div>
        </section>

        <footer className="border-t border-[#DEDED5] pt-5">
          <p className="text-xs text-[#898A81]">
            LEIA © {new Date().getFullYear()} · Todos os direitos reservados.
          </p>
        </footer>
      </div>
    </main>
  )
}