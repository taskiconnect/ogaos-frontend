'use client'
import { getOverview, change, type Range, type Attention } from '@/lib/api/insights'
import { listSales, } from '@/lib/api/finance'
import { listStores } from '@/lib/api/business'
import { money } from '@/lib/domain/money'
import { useAuthStore } from '@/stores/authStore'
import { useEntitlements } from '@/lib/hooks/useEntitlements'
import { useCountUp } from '@/features/dashboard/useCountUp'
import { useQuery } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import {
  CalendarDays,
  ChevronRight,
  Clock3,
  FileText,
  Landmark,
  Package,
  Plus,
  ReceiptText,
  ShoppingCart,
  TrendingDown,
  TrendingUp,
  Wallet,
} from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'
import { Bar, CartesianGrid, Cell, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

const RANGES: { id: Range; label: string }[] = [
  { id: 'today', label: 'Today' },
  { id: 'week', label: 'Week' },
  { id: 'month', label: 'Month' },
]

/** ₦950, ₦12k, ₦1.2m from kobo. */
function compact(kobo: number) {
  const n = kobo / 100
  if (Math.abs(n) >= 1_000_000) return `₦${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}m`
  if (Math.abs(n) >= 1_000) return `₦${Math.round(n / 1_000)}k`
  return `₦${Math.round(n)}`
}
/** Whole naira: ₦486,200 */
const naira = (kobo: number) => `₦${Math.round(kobo / 100).toLocaleString('en-NG')}`

function Delta({ cur, prev, goodWhenDown = false }: { cur: number; prev: number; goodWhenDown?: boolean }) {
  const pct = change(cur, prev)
  if (pct === null) return <b className="font-semibold text-muted-foreground">New</b>
  if (Math.abs(pct) < 0.05) return <b className="font-semibold text-muted-foreground">No change</b>
  const up = pct > 0
  const good = goodWhenDown ? !up : up
  return (
    <b className={`font-semibold ${good ? 'text-emerald-400' : 'text-red-400'}`}>
      {up ? '+' : '−'}
      {Math.abs(pct).toFixed(1)}%
    </b>
  )
}

function Money({ kobo, loading }: { kobo: number; loading: boolean }) {
  const v = useCountUp(loading ? 0 : kobo)
  return <>{loading ? '—' : naira(v)}</>
}

function KPI({ label, icon: Icon, tint, children, note, delay }: { label: string; icon: React.ElementType; tint: string; children: React.ReactNode; note: React.ReactNode; delay: number }) {
  return (
    <article className="oga-rise oga-card rounded-2xl border border-border bg-card p-5" style={{ animationDelay: `${delay}s` }}>
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-gray-300">{label}</p>
        <span className={`grid size-8 place-items-center rounded-lg ${tint}`}>
          <Icon className="size-4" />
        </span>
      </div>
      <p className="mt-3 text-[28px] font-bold leading-tight tracking-tight tabular-nums">{children}</p>
      <p className="mt-2 text-xs text-muted-foreground">{note}</p>
    </article>
  )
}

const ATTENTION: Record<Attention['kind'], { href: string; icon: React.ElementType; tint: string; title: (a: Attention) => string; sub: (a: Attention) => string }> = {
  low_stock: {
    href: '/dashboard/products',
    icon: Package,
    tint: 'bg-red-500/10 text-red-400',
    title: (a) => `${a.count} product${a.count === 1 ? '' : 's'} running low`,
    sub: (a) => (a.names ? `${a.names}${a.count > 2 ? ` and ${a.count - 2} more` : ''}` : 'Restock soon'),
  },
  overdue_invoices: {
    href: '/dashboard/invoices',
    icon: FileText,
    tint: 'bg-blue-500/10 text-blue-400',
    title: (a) => `${a.count} invoice${a.count === 1 ? '' : 's'} overdue`,
    sub: (a) => `${naira(a.amount)} not yet paid`,
  },
  fees_due: {
    href: '/dashboard/fees',
    icon: CalendarDays,
    tint: 'bg-emerald-500/10 text-emerald-400',
    title: (a) => `${a.count} monthly fee${a.count === 1 ? '' : 's'} due soon`,
    sub: (a) => `${naira(a.amount)} due in the next 3 days`,
  },
  debts_overdue: {
    href: '/dashboard/debts',
    icon: Landmark,
    tint: 'bg-gray-500/10 text-gray-300',
    title: (a) => `${a.count} debt${a.count === 1 ? '' : 's'} past due`,
    sub: (a) => `${naira(a.amount)} owed to you`,
  },
}

export default function DashboardPage() {
  const user = useAuthStore((s) => s.user)
  const owner = user?.role === 'owner'
  const ent = useEntitlements()
  const [range, setRange] = useState<Range>('today')
  const [store, setStore] = useState('')

  const stores = useQuery({ queryKey: ['stores', user?.id], queryFn: listStores, enabled: !!user, staleTime: 300_000 })
  const overview = useQuery({
    queryKey: ['insights-overview', user?.id, range, store],
    queryFn: () => getOverview(range, store),
    enabled: !!user,
    staleTime: 60_000,
    refetchOnWindowFocus: true,
  })
  const recent = useQuery({
    queryKey: ['sales', user?.id, 'recent', store],
    queryFn: () => listSales({ limit: 6, store_id: store || undefined }),
    enabled: !!user,
    staleTime: 60_000,
  })

  const d = overview.data
  const loading = overview.isPending
  const cur = d?.current
  const prev = d?.previous
  const storeList = stores.data ?? []
  const canMonthly = owner && ent.has('business_reports')
  const series = (d?.series ?? []).map((p) => ({ ...p, naira: p.total / 100 }))
  const best = series.reduce((m, p, i, a) => (p.total > (a[m]?.total ?? -1) ? i : m), 0)
  const trend = series.map((p, i, a) => {
    const w = a.slice(Math.max(0, i - 1), i + 2)
    return w.reduce((s, x) => s + x.naira, 0) / w.length
  })
  const chart = series.map((p, i) => ({ ...p, trend: trend[i] }))
  const topMax = Math.max(1, ...(d?.top_products ?? []).map((p) => p.total))
  const topSum = Math.max(1, (d?.top_products ?? []).reduce((s, p) => s + p.total, 0))
  const compare = d?.compare_label ?? ''

  return (
    <main className="mx-auto max-w-[1600px] space-y-5 p-5 pb-24 sm:p-8 lg:p-10">
      <header className="oga-rise flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{greeting(user?.role, user?.first_name)}</h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            {new Date().toLocaleDateString('en-NG', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Africa/Lagos' })}
            {storeList.length > 1 ? ` · ${storeList.length} stores` : ''}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {storeList.length > 1 && (
            <label className="flex h-10 items-center gap-2 rounded-xl border border-border bg-card px-3 text-sm oga-card">
              <span className="size-2 rounded-full bg-emerald-500" aria-hidden />
              <span className="sr-only">Store</span>
              <select value={store} onChange={(e) => setStore(e.target.value)} className="bg-transparent font-medium outline-none">
                <option value="">All stores</option>
                {storeList.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          {canMonthly && (
            <Link href="/dashboard/reports/monthly" className="oga-card flex h-10 items-center gap-2 rounded-xl border border-border bg-card px-4 text-sm font-semibold">
              <CalendarDays className="size-4" />
              Monthly report
            </Link>
          )}
          <div role="group" aria-label="Period" className="oga-card relative flex rounded-xl border border-border bg-card p-1">
            {RANGES.map((r) => (
              <button
                key={r.id}
                type="button"
                aria-pressed={range === r.id}
                onClick={() => setRange(r.id)}
                className={`relative h-8 w-[72px] rounded-lg text-sm font-semibold transition-colors ${range === r.id ? 'text-white' : 'text-gray-300 hover:text-white'}`}
              >
                {range === r.id && (
                  <motion.span layoutId="oga-range-pill" transition={{ type: 'spring', stiffness: 420, damping: 36 }} className="bg-oga oga-glow absolute inset-0 rounded-lg" />
                )}
                <span className="relative">{r.label}</span>
              </button>
            ))}
          </div>
          <Link href="/dashboard/sales?new=1" className="flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-white">
            <Plus className="size-4" />
            Record a sale
          </Link>
        </div>
      </header>

      {overview.isError && (
        <div role="alert" className="rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
          The figures could not be loaded. Check your connection and refresh the page.
        </div>
      )}

      <section aria-label="Key figures" className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <KPI label="Sales" icon={ShoppingCart} tint="bg-blue-500/10 text-blue-400" delay={0.05}
          note={<><Delta cur={cur?.sales ?? 0} prev={prev?.sales ?? 0} /> vs {compare}</>}>
          <Money kobo={cur?.sales ?? 0} loading={loading} />
        </KPI>
        {d?.finances !== false ? (
          <>
            <KPI label="Profit" icon={TrendingUp} tint="bg-emerald-500/10 text-emerald-400" delay={0.12}
              note={cur && cur.cost_coverage_pct < 100 && cur.sales > 0 ? `From products with a cost price (${cur.cost_coverage_pct}% of sales)` : <><Delta cur={cur?.gross_profit ?? 0} prev={prev?.gross_profit ?? 0} /> vs {compare}</>}>
              <Money kobo={cur?.gross_profit ?? 0} loading={loading} />
            </KPI>
            <KPI label="Expenses" icon={TrendingDown} tint="bg-red-500/10 text-red-400" delay={0.19}
              note={<><Delta cur={cur?.expenses ?? 0} prev={prev?.expenses ?? 0} goodWhenDown /> vs {compare}</>}>
              <Money kobo={cur?.expenses ?? 0} loading={loading} />
            </KPI>
            <KPI label="Owed to you" icon={Landmark} tint="bg-gray-500/10 text-gray-300" delay={0.26}
              note={<><b className="font-semibold">{d?.owing_customers ?? 0} customers</b> are owing</>}>
              <Money kobo={d?.owed_to_you ?? 0} loading={loading} />
            </KPI>
          </>
        ) : (
          <>
            <KPI label="Number of sales" icon={ReceiptText} tint="bg-emerald-500/10 text-emerald-400" delay={0.12}
              note={<><Delta cur={cur?.sales_count ?? 0} prev={prev?.sales_count ?? 0} /> vs {compare}</>}>
              {loading ? '—' : (cur?.sales_count ?? 0).toLocaleString('en-NG')}
            </KPI>
            <KPI label="Average sale" icon={Wallet} tint="bg-gray-500/10 text-gray-300" delay={0.19} note={`vs ${naira(prev?.average_sale ?? 0)} ${compare}`}>
              <Money kobo={cur?.average_sale ?? 0} loading={loading} />
            </KPI>
            <KPI label="Collected" icon={Wallet} tint="bg-blue-500/10 text-blue-400" delay={0.26} note="Money received on these sales">
              <Money kobo={cur?.collected ?? 0} loading={loading} />
            </KPI>
          </>
        )}
      </section>

      <div className="grid gap-3.5 xl:grid-cols-[minmax(0,2fr)_minmax(300px,1fr)]">
        <section className="oga-rise oga-card rounded-2xl border border-border bg-card p-5" style={{ animationDelay: '.25s' }}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-semibold">Sales trend</h2>
              <p className="text-xs text-muted-foreground">
                {range === 'today' ? 'Sales by hour today' : range === 'week' ? 'Sales by day, last 7 days' : 'Sales by day this month'}
                {store ? '' : ', all stores'}
              </p>
            </div>
            {canMonthly && (
              <Link href="/dashboard/reports/monthly" className="text-sm font-semibold text-primary">
                Each month →
              </Link>
            )}
          </div>
          <div className="mt-4 h-[280px]">
            {loading ? (
              <div className="h-full animate-pulse rounded-xl bg-white/5" />
            ) : (
              <ResponsiveContainer width="100%" height="100%" minWidth={1} minHeight={1} initialDimension={{ width: 320, height: 200 }}>
                <ComposedChart data={chart} margin={{ top: 10, right: 4, left: -8, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke="var(--oga-grid)" strokeDasharray="3 5" />
                  <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: 'var(--oga-axis)', fontSize: 11 }} interval="preserveStartEnd" minTickGap={18} />
                  <YAxis tickLine={false} axisLine={false} width={52} tick={{ fill: 'var(--oga-axis)', fontSize: 11 }} tickFormatter={(v: number) => compact(v * 100)} />
                  <Tooltip
                    cursor={{ fill: 'var(--oga-grid)', opacity: 0.5 }}
                    contentStyle={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 12, color: 'var(--foreground)' }}
                    formatter={(v, name) => (name === 'naira' ? [naira(Number(v) * 100), 'Sales'] : [naira(Number(v) * 100), 'Trend'])}
                  />
                  <Bar dataKey="naira" radius={[5, 5, 0, 0]} maxBarSize={34} animationDuration={900}>
                    {chart.map((_, i) => (
                      <Cell key={i} fill={i === best && chart[best]?.total > 0 ? 'var(--oga-bar-hi)' : 'var(--oga-bar)'} />
                    ))}
                  </Bar>
                  <Line dataKey="trend" type="monotone" stroke="var(--oga-line)" strokeWidth={2.5} dot={false} animationDuration={1400} />
                </ComposedChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>

        <div className="flex min-w-0 flex-col gap-3.5">
          {d?.insight ? (
            <section className="oga-rise bg-oga oga-glow rounded-2xl p-5 text-white" style={{ animationDelay: '.32s' }}>
              <p className="text-[11px] font-semibold tracking-[.16em] text-[#c9e9d1]">OGAOS INSIGHT</p>
              <p className="mt-2 text-[15px] font-medium leading-6">
                {d.insight.product} may run out {d.insight.days_left <= 0 ? 'today' : d.insight.days_left === 1 ? 'tomorrow' : `in about ${d.insight.days_left} days`}.
                You sell about {d.insight.per_day} a day and have {d.insight.stock} left.
              </p>
              <Link href="/dashboard/products" className="mt-3 inline-flex h-9 items-center rounded-lg bg-[#fff] px-4 text-sm font-semibold text-[#1c35ea]">
                Restock now
              </Link>
            </section>
          ) : (
            <section className="oga-rise bg-oga oga-glow rounded-2xl p-5 text-white" style={{ animationDelay: '.32s' }}>
              <p className="text-[11px] font-semibold tracking-[.16em] text-[#c9e9d1]">OGAOS TIP</p>
              <p className="mt-2 text-[15px] font-medium leading-6">Add a cost price to your products and OgaOS shows your real profit on every sale.</p>
              <Link href="/dashboard/products" className="mt-3 inline-flex h-9 items-center rounded-lg bg-[#fff] px-4 text-sm font-semibold text-[#1c35ea]">
                Open products
              </Link>
            </section>
          )}
          <section className="oga-rise oga-card flex-1 rounded-2xl border border-border bg-card p-5" style={{ animationDelay: '.4s' }}>
            <h2 className="font-semibold">Needs attention</h2>
            {(d?.attention ?? []).length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">{loading ? 'Checking…' : 'Nothing needs you right now.'}</p>
            ) : (
              <ul className="mt-2 divide-y divide-border">
                {d!.attention.map((a) => {
                  const m = ATTENTION[a.kind]
                  const Icon = m.icon
                  return (
                    <li key={a.kind}>
                      <Link href={m.href} className="flex items-center gap-3 py-2.5">
                        <span className={`grid size-8 shrink-0 place-items-center rounded-lg ${m.tint}`}>
                          <Icon className="size-4" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-medium">{m.title(a)}</span>
                          <span className="block truncate text-xs text-muted-foreground">{m.sub(a)}</span>
                        </span>
                        <ChevronRight className="size-4 text-muted-foreground" />
                      </Link>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>
        </div>
      </div>

      <div className="grid gap-3.5 xl:grid-cols-[minmax(0,2fr)_minmax(300px,1fr)]">
        <section className="oga-rise oga-card overflow-hidden rounded-2xl border border-border bg-card" style={{ animationDelay: '.45s' }}>
          <div className="flex items-center justify-between px-5 pt-5">
            <h2 className="font-semibold">Recent sales</h2>
            <Link href="/dashboard/sales" className="text-sm font-semibold text-primary">
              View all
            </Link>
          </div>
          <div className="overflow-x-auto p-3">
            <table className="w-full text-left text-sm">
              <thead className="text-xs text-muted-foreground">
                <tr>
                  {['Sale', 'Customer', 'Total', 'Status'].map((t, i) => (
                    <th key={t} className={`bg-white/5 px-3 py-2 font-medium ${i === 0 ? 'hidden rounded-l-lg sm:table-cell' : ''} ${i === 1 ? 'rounded-l-lg sm:rounded-none' : ''} ${i === 3 ? 'rounded-r-lg' : ''} ${t === 'Total' ? 'text-right' : ''}`}>
                      {t}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(recent.data?.data ?? []).map((s) => {
                  const name = s.customer ? `${s.customer.first_name} ${s.customer.last_name}` : 'Walk-in customer'
                  const st = statusOf(s)
                  return (
                    <tr key={s.id} className="hover:bg-white/[0.03]">
                      <td className="hidden px-3 py-3 tabular-nums text-muted-foreground sm:table-cell">{s.sale_number}</td>
                      <td className="px-3 py-3">
                        <span className="flex items-center gap-2.5">
                          <span className="grid size-7 place-items-center rounded-full bg-blue-500/10 text-[11px] font-bold text-blue-400">{initials(name)}</span>
                          <span>
                            <span className="block font-medium">{name}</span>
                            <span className="flex items-center gap-1 text-xs text-muted-foreground">
                              <Clock3 className="size-3" />
                              {new Date(s.created_at).toLocaleString('en-NG', { hour: 'numeric', minute: '2-digit', day: 'numeric', month: 'short', timeZone: 'Africa/Lagos' })}
                            </span>
                          </span>
                        </span>
                      </td>
                      <td className="px-3 py-3 text-right font-semibold tabular-nums">{money(s.total_amount)}</td>
                      <td className="px-3 py-3">
                        <span className={`rounded-md px-2 py-0.5 text-xs font-semibold ${st.cls}`}>{st.label}</span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
            {!recent.isPending && !(recent.data?.data ?? []).length && (
              <p className="py-8 text-center text-sm text-muted-foreground">No sales yet. Record your first sale to see it here.</p>
            )}
          </div>
        </section>

        <section className="oga-rise oga-card rounded-2xl border border-border bg-card p-5" style={{ animationDelay: '.52s' }}>
          <h2 className="font-semibold">Top products</h2>
          <p className="text-xs text-muted-foreground">{RANGES.find((r) => r.id === range)?.label}{store ? '' : ', all stores'}</p>
          <div className="mt-4 space-y-3.5">
            {(d?.top_products ?? []).map((p) => (
              <div key={p.name}>
                <div className="flex justify-between gap-3 text-sm">
                  <span className="truncate font-medium">{p.name}</span>
                  <span className="shrink-0 tabular-nums text-muted-foreground">
                    {naira(p.total)} · {Math.round((p.total / topSum) * 100)}%
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10">
                  <motion.div className="bg-oga h-full rounded-full" initial={{ width: 0 }} animate={{ width: `${(p.total / topMax) * 100}%` }} transition={{ duration: 0.9, ease: [0.2, 0.7, 0.2, 1] }} />
                </div>
              </div>
            ))}
            {!loading && !(d?.top_products ?? []).length && <p className="text-sm text-muted-foreground">No products sold in this period yet.</p>}
          </div>
        </section>
      </div>
    </main>
  )
}

function statusOf(s: { status: string; balance_due: number; amount_paid: number }) {
  if (s.status === 'cancelled') return { label: 'Cancelled', cls: 'bg-white/10 text-gray-400' }
  if (s.balance_due > 0 && s.amount_paid > 0) return { label: 'Part paid', cls: 'bg-white/10 text-gray-300' }
  if (s.balance_due > 0) return { label: 'Owing', cls: 'bg-red-500/10 text-red-400' }
  return { label: 'Paid', cls: 'bg-emerald-500/10 text-emerald-400' }
}

function initials(name: string) {
  return name.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('')
}

/** Owners are greeted as "Oga"; staff by their own name only. */
function greeting(role?: string, firstName?: string) {
  const h = Number(new Date().toLocaleString('en-GB', { hour: 'numeric', hour12: false, timeZone: 'Africa/Lagos' }))
  const part = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'
  const name = firstName?.trim()
  if (role === 'owner') return name ? `${part}, Oga ${name}` : `${part}, Oga`
  return name ? `${part}, ${name}` : part
}
