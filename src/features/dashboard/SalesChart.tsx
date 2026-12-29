'use client'
import { Plus, TrendingUp } from 'lucide-react'
import Link from 'next/link'
import { useMemo, useState } from 'react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

type Sale = { created_at: string; total_amount: number; amount_paid: number; balance_due: number }

type Point = {
  date: string // YYYY-MM-DD (Lagos)
  label: string // "4 Dec"
  sales: number // naira
  paid: number
  owed: number
  count: number
  cumulative: number
  isToday: boolean
}

/** Whole naira for headline figures: ₦1,005,620 */
const naira = (amount: number) => `₦${Math.round(amount).toLocaleString('en-NG')}`

const lagosDate = (d: Date) => d.toLocaleDateString('en-CA', { timeZone: 'Africa/Lagos' })

/** ₦950, ₦12k, ₦1.2m */
function compact(naira: number) {
  if (naira >= 1_000_000) return `₦${(naira / 1_000_000).toFixed(naira >= 10_000_000 ? 0 : 1).replace(/\.0$/, '')}m`
  if (naira >= 1_000) return `₦${Math.round(naira / 1_000)}k`
  return `₦${Math.round(naira)}`
}

function buildSeries(sales: Sale[]): Point[] {
  const today = lagosDate(new Date())
  const [y, m] = today.split('-').map(Number)
  const todayNum = Number(today.slice(8, 10))
  const byDay = new Map<string, { sales: number; paid: number; owed: number; count: number }>()
  for (const s of sales) {
    const key = lagosDate(new Date(s.created_at))
    const cur = byDay.get(key) ?? { sales: 0, paid: 0, owed: 0, count: 0 }
    cur.sales += s.total_amount / 100
    cur.paid += s.amount_paid / 100
    cur.owed += s.balance_due / 100
    cur.count += 1
    byDay.set(key, cur)
  }
  const out: Point[] = []
  let running = 0
  // Every day of the month so far, including days with no sales.
  for (let d = 1; d <= todayNum; d++) {
    const date = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
    const v = byDay.get(date) ?? { sales: 0, paid: 0, owed: 0, count: 0 }
    running += v.sales
    out.push({
      date,
      label: new Date(`${date}T12:00:00`).toLocaleDateString('en-NG', { day: 'numeric', month: 'short' }),
      ...v,
      cumulative: running,
      isToday: date === today,
    })
  }
  return out
}

function ChartTooltip({ active, payload, mode }: { active?: boolean; payload?: { payload: Point }[]; mode: Mode }) {
  if (!active || !payload?.length) return null
  const p = payload[0].payload
  return (
    <div className="min-w-48 rounded-xl border border-border bg-popover p-3 text-xs shadow-xl">
      <p className="mb-2 font-semibold text-foreground">
        {new Date(`${p.date}T12:00:00`).toLocaleDateString('en-NG', { weekday: 'long', day: 'numeric', month: 'long' })}
      </p>
      {mode === 'daily' ? (
        <dl className="space-y-1">
          <div className="flex justify-between gap-4">
            <dt className="text-muted-foreground">Sales ({p.count})</dt>
            <dd className="font-semibold tabular-nums">{naira(p.sales)}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="flex items-center gap-1.5 text-muted-foreground">
              <span className="size-2 rounded-sm bg-blue-500" /> Paid
            </dt>
            <dd className="tabular-nums">{naira(p.paid)}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="flex items-center gap-1.5 text-muted-foreground">
              <span className="size-2 rounded-sm bg-amber-400" /> Still owed
            </dt>
            <dd className="tabular-nums">{naira(p.owed)}</dd>
          </div>
        </dl>
      ) : (
        <p className="flex justify-between gap-4">
          <span className="text-muted-foreground">Month so far</span>
          <span className="font-semibold tabular-nums">{naira(p.cumulative)}</span>
        </p>
      )}
    </div>
  )
}

type Mode = 'daily' | 'running'

export function SalesChart({ sales, loading, error }: { sales: Sale[]; loading: boolean; error: boolean }) {
  const [mode, setMode] = useState<Mode>('daily')
  const series = useMemo(() => buildSeries(sales), [sales])
  const total = series.length ? series[series.length - 1].cumulative : 0
  const best = series.reduce<Point | null>((b, p) => (p.sales > 0 && (!b || p.sales > b.sales) ? p : b), null)
  const average = series.length ? total / series.length : 0
  const today = series.find((p) => p.isToday)
  const monthName = new Date().toLocaleDateString('en-NG', { month: 'long', timeZone: 'Africa/Lagos' })
  const hasSales = total > 0
  const tickEvery = series.length > 20 ? 4 : series.length > 10 ? 2 : 0

  return (
    <section className="min-w-0 rounded-2xl border border-border bg-card p-5 sm:p-6 oga-card">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Sales in {monthName}</h2>
          <p className="mt-1 text-xs text-muted-foreground">Each day’s sales, split into what was paid and what is still owed</p>
        </div>
        <div className="flex rounded-xl border border-border p-1 text-xs" role="tablist" aria-label="Chart view">
          {(
            [
              ['daily', 'Daily'],
              ['running', 'Month so far'],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              role="tab"
              aria-selected={mode === value}
              onClick={() => setMode(value)}
              className={`rounded-lg px-3 py-1.5 font-medium transition-colors ${mode === value ? 'bg-blue-600 text-white' : 'text-muted-foreground hover:text-foreground'}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ['This month', naira(total)],
          ['Today', naira(today?.sales ?? 0)],
          ['Daily average', naira(average)],
          ['Best day', best ? `${best.label} · ${compact(best.sales)}` : '—'],
        ].map(([k, v]) => (
          <div key={k} className="rounded-xl bg-muted/40 px-3 py-2.5">
            <dt className="text-[11px] text-muted-foreground">{k}</dt>
            <dd className="mt-0.5 truncate text-sm font-semibold tabular-nums sm:text-base">{loading ? '—' : v}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-5 h-64 sm:h-72">
        {loading ? (
          <div className="h-full animate-pulse rounded-xl bg-muted/40" aria-label="Loading sales" />
        ) : error ? (
          <div className="grid h-full place-items-center text-sm text-muted-foreground">
            Sales could not be loaded. Use refresh to try again.
          </div>
        ) : !hasSales ? (
          <div className="grid h-full place-items-center rounded-xl border border-dashed border-border text-center">
            <div>
              <TrendingUp className="mx-auto size-7 text-blue-400" />
              <p className="mt-3 font-medium">No sales recorded in {monthName} yet</p>
              <p className="mt-1 text-sm text-muted-foreground">Your daily sales will show here as you record them.</p>
              <Link
                href="/dashboard/sales?new=1"
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white"
              >
                <Plus className="size-4" /> Record a sale
              </Link>
            </div>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%" minWidth={1} minHeight={1} initialDimension={{ width: 320, height: 200 }}>
            {mode === 'daily' ? (
              <BarChart data={series} margin={{ top: 8, right: 4, left: 0, bottom: 0 }} barCategoryGap="18%">
                <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="4 4" />
                <XAxis
                  dataKey="label"
                  tickLine={false}
                  axisLine={false}
                  fontSize={11}
                  interval={tickEvery}
                  tick={{ fill: 'var(--muted-foreground)' }}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  fontSize={11}
                  width={52}
                  tickFormatter={compact}
                  tick={{ fill: 'var(--muted-foreground)' }}
                />
                <Tooltip cursor={{ fill: 'rgba(59,130,246,0.08)' }} content={<ChartTooltip mode="daily" />} />
                {average > 0 && (
                  <ReferenceLine
                    y={average}
                    stroke="var(--muted-foreground)"
                    strokeDasharray="5 5"
                    strokeOpacity={0.6}
                    label={{ value: 'average', position: 'insideTopRight', fontSize: 10, fill: 'var(--muted-foreground)' }}
                  />
                )}
                <Bar dataKey="paid" stackId="s" fill="#3b82f6" maxBarSize={36} />
                <Bar dataKey="owed" stackId="s" fill="#fbbf24" radius={[6, 6, 0, 0]} maxBarSize={36} />
              </BarChart>
            ) : (
              <AreaChart data={series} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="runningFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#3b82f6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="4 4" />
                <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={11} interval={tickEvery} tick={{ fill: 'var(--muted-foreground)' }} />
                <YAxis tickLine={false} axisLine={false} fontSize={11} width={52} tickFormatter={compact} tick={{ fill: 'var(--muted-foreground)' }} />
                <Tooltip content={<ChartTooltip mode="running" />} />
                <Area type="stepAfter" dataKey="cumulative" stroke="#3b82f6" strokeWidth={2.5} fill="url(#runningFill)" />
              </AreaChart>
            )}
          </ResponsiveContainer>
        )}
      </div>

      {mode === 'daily' && hasSales && (
        <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-sm bg-blue-500" /> Paid
          </span>
          <span className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-sm bg-amber-400" /> Still owed
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-4 border-t border-dashed border-muted-foreground" /> Daily average
          </span>
        </div>
      )}
    </section>
  )
}
