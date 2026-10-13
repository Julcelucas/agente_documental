
import { useEffect, useState } from 'react'
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts'

import { supabase } from '../../lib/supabase'

const API_URL = 'http://localhost:3000'

function obterUltimosSeteDias(documentos) {
  const hoje = new Date()
  const dias = []

  for (let i = 6; i >= 0; i--) {
    const data = new Date(hoje)
    data.setDate(hoje.getDate() - i)
    data.setHours(0, 0, 0, 0)

    const seguinte = new Date(data)
    seguinte.setDate(data.getDate() + 1)

    const documentosDoDia = documentos.filter((documento) => {
      const criadoEm = new Date(documento.criado_em)
      return criadoEm >= data && criadoEm < seguinte
    })

    dias.push({
      day: new Intl.DateTimeFormat('pt-PT', {
        weekday: 'short',
      })
        .format(data)
        .replace('.', ''),
      documents: documentosDoDia.length,
      verified: documentosDoDia.filter(
        (documento) => documento.estado === 'concluido',
      ).length,
    })
  }

  return dias
}

export default function ActivityChart() {
  const [activityData, setActivityData] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  useEffect(() => {
    let ativo = true

    async function carregarAtividade() {
      try {
        const {
          data: { session },
          error: erroSessao,
        } = await supabase.auth.getSession()

        if (erroSessao) {
          throw new Error('Não foi possível verificar a sessão.')
        }

        if (!session?.access_token) {
          throw new Error(
            'Sessão não encontrada. Inicia sessão novamente.',
          )
        }

        const resposta = await fetch(`${API_URL}/api/documentos`, {
          headers: {
            Authorization: `Bearer ${session.access_token}`,
          },
        })

        const resultado = await resposta.json()

        if (!resposta.ok || !resultado.sucesso) {
          throw new Error(
            resultado.mensagem ||
              'Não foi possível carregar a atividade.',
          )
        }

        if (ativo) {
          setActivityData(
            obterUltimosSeteDias(resultado.documentos),
          )
          setError(false)
        }
      } catch (err) {
        console.error(
          'Erro ao carregar atividade documental:',
          err.message,
        )

        if (ativo) setError(true)
      } finally {
        if (ativo) setLoading(false)
      }
    }

    carregarAtividade()

    return () => {
      ativo = false
    }
  }, [])

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6">
      <div className="mb-7 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h3 className="text-base font-bold text-slate-900">
            Atividade documental
          </h3>
          <p className="mt-1 text-sm text-slate-400">
            Volume de documentos e verificações concluídas
          </p>
        </div>

        <div className="flex items-center gap-4 text-xs font-medium text-slate-500">
          <span className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-blue-600" />
            Documentos
          </span>
          <span className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
            Verificados
          </span>
        </div>
      </div>

      {loading ? (
        <div className="flex h-72 items-center justify-center text-sm text-slate-500">
          A carregar atividade...
        </div>
      ) : error ? (
        <div className="flex h-72 items-center justify-center text-sm text-rose-600">
          Não foi possível carregar a atividade documental.
        </div>
      ) : (
        <>
          {activityData.every((dia) => dia.documents === 0) && (
            <p className="mb-3 text-xs text-slate-400">
              Sem documentos registados nos últimos sete dias.
            </p>
          )}

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={activityData}
                margin={{ top: 5, right: 5, left: -20, bottom: 0 }}
              >
                <defs>
                  <linearGradient
                    id="documentsFill"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="0%" stopColor="#2563EB" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#2563EB" stopOpacity={0} />
                  </linearGradient>

                  <linearGradient
                    id="verifiedFill"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="0%" stopColor="#10B981" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                  </linearGradient>
                </defs>

                <CartesianGrid
                  stroke="#E2E8F0"
                  strokeDasharray="4 4"
                  vertical={false}
                />

                <XAxis
                  dataKey="day"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#94A3B8', fontSize: 12 }}
                  dy={10}
                />

                <YAxis
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#94A3B8', fontSize: 12 }}
                />

                <Tooltip
                  contentStyle={{
                    borderRadius: 12,
                    border: '1px solid #E2E8F0',
                    boxShadow: '0 8px 24px rgba(15, 23, 42, 0.08)',
                  }}
                />

                <Area
                  type="monotone"
                  dataKey="documents"
                  name="Documentos"
                  stroke="#2563EB"
                  strokeWidth={2.5}
                  fill="url(#documentsFill)"
                  activeDot={{ r: 5 }}
                />

                <Area
                  type="monotone"
                  dataKey="verified"
                  name="Verificados"
                  stroke="#10B981"
                  strokeWidth={2.5}
                  fill="url(#verifiedFill)"
                  activeDot={{ r: 5 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </>
      )}
    </section>
  )
}
