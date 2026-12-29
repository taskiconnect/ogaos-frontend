'use client'
import { getMonthly, change } from '@/lib/api/insights'
import { listStores } from '@/lib/api/business'
import { methodLabel } from '@/lib/api/reports'
import { useAuthStore } from '@/stores/authStore'
import { useCountUp } from '@/features/dashboard/useCountUp'
import { useQuery } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { ChevronLeft, ChevronRight, Download } from 'lucide-react'
import Link from 'next/link'
import { useMemo, useState } from 'react'
import { Bar, CartesianGrid, Cell, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

const naira = (kobo: number) => `${kobo < 0 ? '−' : ''}₦${Math.abs(Math.round(kobo / 100)).toLocaleString('en-NG')}`
function compact(kobo: number) {
  const n = kobo / 100
  if (Math.abs(n) >= 1_000_000) return `₦${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}m`
  if (Math.abs(n) >= 1_000) return `₦${Math.round(n / 1_000)}k`
  return `₦${Math.round(n)}`
}
const PAY_COLOURS = ['#1c35ea', '#0b7a5e', '#93b4ff', '#abdfb9', '#6b6f76', '#c7d0fa']

function Pct({ cur, prev, goodWhenDown = false }: { cur: number; prev: number; goodWhenDown?: boolean }) {
  const p = change(cur, prev)
  if (p === null) return <b className="font-semibold text-muted-foreground">New</b>
  if (Math.abs(p) < 0.05) return <b className="font-semibold text-muted-foreground">No change</b>
  const good = goodWhenDown ? p < 0 : p > 0
  return <b className={`font-semibold ${good ? 'text-emerald-400' : 'text-red-400'}`}>{p > 0 ? '+' : '−'}{Math.abs(p).toFixed(1)}%</b>
}

function Count({ kobo }: { kobo: number }) {
  return <>{naira(useCountUp(kobo, 900))}</>
}

export default function MonthlyReportPage() {
  const user = useAuthStore((s) => s.user)
  const now = new Date(new Date().toLocaleString('en-US', { timeZone: 'Africa/Lagos' }))
  const [year, setYear] = useState(now.getFullYear())
  const [month, setMonth] = useState(now.getMonth() + 1)
  const [store, setStore] = useState('')
  const stores = useQuery({ queryKey: ['stores', user?.id], queryFn: listStores, enabled: !!user, staleTime: 300_000 })
  const q = useQuery({
    queryKey: ['insights-monthly', user?.id, year, month, store],
    queryFn: () => getMonthly(year, month, store),
    enabled: !!user && user.role === 'owner',
    placeholderData: (prev) => prev,
    staleTime: 60_000,
  })
  const d = q.data
  const row = d?.months[month - 1]
  const prevRow = month > 1 ? d?.months[month - 2] : undefined
  const t = row?.totals
  const pt = prevRow?.totals
  const live = row && !row.final && !row.future
  const go = (m: number) => {
    if (m < 1) { setYear(year - 1); setMonth(12); return }
    if (m > 12) { if (year < now.getFullYear()) { setYear(year + 1); setMonth(1) } return }
    if (year === now.getFullYear() && m > now.getMonth() + 1) return
    setMonth(m)
  }
  const chart = useMemo(() => (d?.months ?? []).map((r) => ({ name: r.name.slice(0, 3), m: r.month, sales: r.totals.sales / 100, net: r.totals.net_profit / 100, future: r.future })), [d])
  const storeTotal = Math.max(1, (d?.detail.stores ?? []).reduce((s, x) => s + x.total, 0))
  const payTotal = Math.max(1, (d?.detail.payment_methods ?? []).reduce((s, x) => s + x.total, 0))

  if (user && user.role !== 'owner') {
    return <main className="p-10 text-sm text-muted-foreground">Only the business owner can see the monthly report.</main>
  }

  const kpis = t
    ? [
        { label: 'Sales', value: t.sales, prev: pt?.sales ?? 0 },
        { label: 'Gross profit', value: t.gross_profit, prev: pt?.gross_profit ?? 0, note: t.sales ? `${((t.gross_profit / t.sales) * 100).toFixed(1)}% margin` : undefined },
        { label: 'Expenses', value: t.expenses, prev: pt?.expenses ?? 0, down: true },
        { label: 'Net profit', value: t.net_profit, prev: pt?.net_profit ?? 0 },
        { label: 'Number of sales', value: t.sales_count, prev: pt?.sales_count ?? 0, plain: true },
        { label: 'Average sale', value: t.average_sale, prev: pt?.average_sale ?? 0 },
      ]
    : []

  return (
    <main className="mx-auto max-w-[1600px] space-y-4 p-5 pb-24 sm:p-8 lg:p-10">
      <div className="flex flex-wrap items-center gap-2">
        <Link href="/dashboard" className="oga-card flex h-9 items-center gap-1.5 rounded-xl border border-border bg-card px-3 text-sm font-medium">
          <ChevronLeft className="size-4" /> Dashboard
        </Link>
        <Link href="/dashboard/reports" className="text-sm text-muted-foreground hover:text-foreground">
          Weekly and monthly summaries
        </Link>
        <div className="flex-1" />
        {(stores.data ?? []).length > 1 && (
          <label className="oga-card flex h-9 items-center gap-2 rounded-xl border border-border bg-card px-3 text-sm">
            <span className="size-2 rounded-full bg-emerald-500" aria-hidden />
            <span className="sr-only">Store</span>
            <select value={store} onChange={(e) => setStore(e.target.value)} className="bg-transparent font-medium outline-none">
              <option value="">All stores</option>
              {(stores.data ?? []).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </label>
        )}
        <button type="button" onClick={() => window.print()} className="flex h-9 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-white">
          <Download className="size-4" /> Print or save PDF
        </button>
      </div>

      <header className="oga-rise flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Monthly report</h1>
          <p className="mt-1 text-sm text-muted-foreground">Sales, profit and expenses for each month{store ? '' : ', all stores'}</p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" aria-label="Previous month" onClick={() => go(month - 1)} className="oga-card grid size-9 place-items-center rounded-xl border border-border bg-card">
            <ChevronLeft className="size-4" />
          </button>
          <div className="min-w-[180px] text-center">
            <p className="text-lg font-bold">{row?.name ?? ''} {year}</p>
            <p className={`text-xs font-semibold ${live ? 'text-primary' : 'text-muted-foreground'}`}>
              {live ? `In progress · ${d?.detail.days_so_far} of ${d?.detail.days} days` : 'Closed month'}
            </p>
          </div>
          <button type="button" aria-label="Next month" onClick={() => go(month + 1)} className="oga-card grid size-9 place-items-center rounded-xl border border-border bg-card">
            <ChevronRight className="size-4" />
          </button>
        </div>
      </header>

      <div className="flex flex-wrap items-center gap-2">
        <div role="group" aria-label="Pick a month" className="oga-card flex flex-wrap gap-0.5 rounded-xl border border-border bg-card p-1">
          {(d?.months ?? []).map((r) => (
            <button key={r.month} type="button" disabled={r.future} aria-pressed={r.month === month} onClick={() => setMonth(r.month)}
              className={`relative h-8 min-w-[46px] rounded-lg px-2 text-xs font-semibold transition-colors disabled:opacity-35 ${r.month === month ? 'text-white' : 'text-gray-300 hover:text-white'}`}>
              {r.month === month && <motion.span layoutId="oga-month-pill" transition={{ type: 'spring', stiffness: 420, damping: 36 }} className="bg-oga absolute inset-0 rounded-lg" />}
              <span className="relative">{r.name.slice(0, 3)}</span>
            </button>
          ))}
        </div>
        {(d?.years ?? []).length > 1 && (
          <select aria-label="Year" value={year} onChange={(e) => { setYear(Number(e.target.value)); setMonth(12) }} className="oga-card h-10 rounded-xl border border-border bg-card px-3 text-sm font-semibold">
            {d!.years.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
        )}
      </div>

      {q.isError && <p role="alert" className="rounded-xl bg-red-500/10 p-4 text-sm text-red-300">The report could not be loaded. Your package may not include business summaries, or the connection dropped.</p>}

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
        {kpis.map((k, i) => (
          <article key={k.label} className="oga-rise oga-card rounded-2xl border border-border bg-card p-4" style={{ animationDelay: `${0.04 + i * 0.05}s` }}>
            <p className="text-xs font-medium text-gray-300">{k.label}</p>
            <p className="mt-2 text-2xl font-bold tracking-tight tabular-nums">{k.plain ? k.value.toLocaleString('en-NG') : <Count kobo={k.value} />}</p>
            <p className="mt-1.5 text-xs text-muted-foreground">
              <Pct cur={k.value} prev={k.prev} goodWhenDown={k.down} /> {k.note ?? (prevRow ? `vs ${prevRow.name}` : '')}
            </p>
          </article>
        ))}
      </section>
      {t && t.sales > 0 && t.cost_coverage_pct < 100 && (
        <p className="text-xs text-muted-foreground">Profit counts only products that have a cost price ({t.cost_coverage_pct}% of this month&apos;s sales). Add cost prices in Products for a full picture.</p>
      )}

      <section className="oga-rise oga-card rounded-2xl border border-border bg-card p-5" style={{ animationDelay: '.2s' }}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-semibold">Sales and net profit, {year}</h2>
            <p className="text-xs text-muted-foreground">Tap a month to open it</p>
          </div>
          <div className="flex gap-4 text-xs text-gray-300">
            <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm" style={{ background: 'var(--oga-bar)' }} />Sales</span>
            <span className="flex items-center gap-1.5"><span className="h-0.5 w-3.5 rounded" style={{ background: 'var(--oga-line)' }} />Net profit</span>
          </div>
        </div>
        <div className="mt-4 h-[260px]">
          <ResponsiveContainer width="100%" height="100%" minWidth={1} minHeight={1} initialDimension={{ width: 320, height: 200 }}>
            <ComposedChart data={chart} margin={{ top: 8, right: 4, left: -8, bottom: 0 }} onClick={(e) => { const m = (e as { activePayload?: { payload: { m: number; future: boolean } }[] })?.activePayload?.[0]?.payload; if (m && !m.future) setMonth(m.m) }}>
              <CartesianGrid vertical={false} stroke="var(--oga-grid)" strokeDasharray="3 5" />
              <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fill: 'var(--oga-axis)', fontSize: 11 }} />
              <YAxis tickLine={false} axisLine={false} width={52} tick={{ fill: 'var(--oga-axis)', fontSize: 11 }} tickFormatter={(v: number) => compact(v * 100)} />
              <Tooltip cursor={{ fill: 'var(--oga-grid)', opacity: 0.5 }} contentStyle={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 12, color: 'var(--foreground)' }}
                formatter={(v, n) => [naira(Number(v) * 100), n === 'sales' ? 'Sales' : 'Net profit']} />
              <Bar dataKey="sales" radius={[6, 6, 0, 0]} maxBarSize={40} animationDuration={900} style={{ cursor: 'pointer' }}>
                {chart.map((c) => <Cell key={c.m} fill={c.m === month ? 'var(--oga-bar-hi)' : 'var(--oga-bar)'} />)}
              </Bar>
              <Line dataKey="net" type="monotone" stroke="var(--oga-line)" strokeWidth={2.5} dot={false} animationDuration={1300} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </section>

      <div className="grid gap-3.5 xl:grid-cols-[minmax(0,2fr)_minmax(300px,1fr)]">
        <section className="oga-rise oga-card overflow-hidden rounded-2xl border border-border bg-card" style={{ animationDelay: '.28s' }}>
          <h2 className="px-5 pt-5 font-semibold">Month by month</h2>
          <div className="overflow-x-auto p-3">
            <table className="w-full min-w-[680px] text-sm">
              <thead className="text-xs text-muted-foreground">
                <tr className="text-right">
                  {['Month', 'Sales', 'Gross profit', 'Expenses', 'Net profit', 'No. of sales', 'Net vs last month'].map((h, i) => (
                    <th key={h} className={`bg-white/5 px-3 py-2 font-medium ${i === 0 ? 'rounded-l-lg text-left' : ''} ${i === 6 ? 'rounded-r-lg' : ''}`}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(d?.months ?? []).filter((r) => !r.future).slice().reverse().map((r) => {
                  const before = d!.months[r.month - 2]?.totals
                  return (
                    <tr key={r.month} onClick={() => setMonth(r.month)} className={`cursor-pointer text-right tabular-nums hover:bg-white/[0.03] ${r.month === month ? 'bg-white/[0.04]' : ''}`}>
                      <td className="px-3 py-2.5 text-left font-medium">
                        {r.name}
                        {!r.final && <span className="ml-1.5 whitespace-nowrap rounded-md bg-blue-500/10 px-1.5 py-0.5 text-[11px] font-semibold text-blue-400">so far</span>}
                      </td>
                      <td className="px-3 py-2.5">{naira(r.totals.sales)}</td>
                      <td className="px-3 py-2.5 text-gray-300">{naira(r.totals.gross_profit)}</td>
                      <td className="px-3 py-2.5 text-gray-300">{naira(r.totals.expenses)}</td>
                      <td className="px-3 py-2.5 font-semibold">{naira(r.totals.net_profit)}</td>
                      <td className="px-3 py-2.5 text-gray-300">{r.totals.sales_count.toLocaleString('en-NG')}</td>
                      <td className="px-3 py-2.5">{before ? <Pct cur={r.totals.net_profit} prev={before.net_profit} /> : '—'}</td>
                    </tr>
                  )
                })}
              </tbody>
              {d && (
                <tfoot>
                  <tr className="border-t border-border text-right font-bold tabular-nums">
                    <td className="px-3 py-3 text-left">{year} total</td>
                    <td className="px-3 py-3">{naira(d.year_totals.sales)}</td>
                    <td className="px-3 py-3">{naira(d.year_totals.gross_profit)}</td>
                    <td className="px-3 py-3">{naira(d.year_totals.expenses)}</td>
                    <td className="px-3 py-3">{naira(d.year_totals.net_profit)}</td>
                    <td className="px-3 py-3">{d.year_totals.sales_count.toLocaleString('en-NG')}</td>
                    <td />
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </section>

        <div className="flex min-w-0 flex-col gap-3.5">
          <section className="oga-rise oga-card rounded-2xl border border-border bg-card p-5" style={{ animationDelay: '.34s' }}>
            <h2 className="font-semibold">{row?.name} by store</h2>
            <div className="mt-3 space-y-3">
              {(d?.detail.stores ?? []).map((s) => (
                <div key={s.name}>
                  <div className="flex justify-between gap-3 text-sm"><span className="font-medium">{s.name}</span><span className="tabular-nums text-muted-foreground">{naira(s.total)} · {Math.round((s.total / storeTotal) * 100)}%</span></div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10"><motion.div className="bg-oga h-full rounded-full" initial={{ width: 0 }} animate={{ width: `${(s.total / storeTotal) * 100}%` }} transition={{ duration: 0.8 }} /></div>
                </div>
              ))}
              {!(d?.detail.stores ?? []).length && <p className="text-sm text-muted-foreground">No sales this month.</p>}
            </div>
          </section>
          <section className="oga-rise oga-card rounded-2xl border border-border bg-card p-5" style={{ animationDelay: '.4s' }}>
            <h2 className="font-semibold">How customers paid</h2>
            <div className="mt-3 flex h-3 gap-0.5 overflow-hidden rounded-full">
              {(d?.detail.payment_methods ?? []).map((p, i) => <span key={p.name} style={{ width: `${(p.total / payTotal) * 100}%`, background: PAY_COLOURS[i % PAY_COLOURS.length] }} />)}
            </div>
            <ul className="mt-3 grid grid-cols-2 gap-2 text-xs">
              {(d?.detail.payment_methods ?? []).map((p, i) => (
                <li key={p.name} className="flex items-center gap-1.5">
                  <span className="size-2.5 rounded-sm" style={{ background: PAY_COLOURS[i % PAY_COLOURS.length] }} />
                  <span className="flex-1 text-gray-300">{methodLabel(p.name)}</span>
                  <b>{Math.round((p.total / payTotal) * 100)}%</b>
                </li>
              ))}
            </ul>
          </section>
          <section className="oga-rise oga-card rounded-2xl border border-border bg-card p-5 text-sm" style={{ animationDelay: '.46s' }}>
            <h2 className="mb-2 font-semibold">Highlights</h2>
            {[
              ['Best day', d?.detail.best_day ? `${d.detail.best_day.label} · ${naira(d.detail.best_day.total)}` : '—'],
              ['Top product', d?.detail.top_products[0]?.name ?? '—'],
              ['Biggest expense', d?.detail.biggest_expense ? `${d.detail.biggest_expense.name} · ${naira(d.detail.biggest_expense.total)}` : '—'],
              ['New customers', String(d?.detail.new_customers ?? 0)],
            ].map(([k, v]) => (
              <p key={k} className="flex justify-between gap-3 py-1"><span className="text-gray-300">{k}</span><b className="text-right">{v}</b></p>
            ))}
          </section>
        </div>
      </div>
    </main>
  )
}
