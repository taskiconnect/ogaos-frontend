'use client'
import { useBusinessOverview } from '@/features/dashboard/useBusinessOverview'
import { money } from '@/lib/domain/money'
import { useAuthStore } from '@/stores/authStore'
import {
  ArrowRight,
  ArrowUpRight,
  Package,
  Plus,
  Receipt,
  RefreshCw,
  ShoppingBag,
  Wallet,
} from 'lucide-react'
import { SalesChart } from '@/features/dashboard/SalesChart'
import { TodayCard } from '@/features/dashboard/TodayCard'
import Link from 'next/link'
export default function DashboardPage() {
  const user = useAuthStore((s) => s.user)
  const overview = useBusinessOverview()
  const stats = [
    {
      label: 'Paid on this month’s sales',
      value: money(overview.paid),
      hint: 'Payments attached to sales created this month',
      icon: Wallet,
      color: 'text-blue-400',
      bg: 'bg-blue-500/10',
    },
    {
      label: 'This month’s sales value',
      value: money(overview.billed),
      hint: `${overview.sales.length} recorded transactions`,
      icon: ShoppingBag,
      color: 'text-violet-400',
      bg: 'bg-violet-500/10',
    },
    {
      label: 'Outstanding sales balances',
      value: money(overview.outstanding),
      hint: `${overview.pending.length} sales awaiting full payment`,
      icon: Receipt,
      color: 'text-amber-400',
      bg: 'bg-amber-500/10',
    },
  ]
  return (
    <main className="mx-auto max-w-[1600px] space-y-7 p-5 pb-24 sm:p-8 lg:p-10">
      <header className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[.2em] text-blue-400">
            Your business, at a glance
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
            {greeting(user?.role, user?.first_name)}
          </h1>
          <p className="mt-3 text-sm text-muted-foreground">
            A clearer view of your sales and the work ahead.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            aria-label="Refresh overview"
            onClick={() => {
              void overview.monthly.refetch()
              void overview.partial.refetch()
            }}
            className="rounded-xl border border-border p-3 hover:bg-muted"
          >
            <RefreshCw className="size-4" />
          </button>
          <Link
            href="/dashboard/sales?new=1"
            className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-500"
          >
            <Plus className="size-4" />
            Record a sale
          </Link>
        </div>
      </header>
      <TodayCard sales={overview.sales} loading={overview.loading} error={overview.error} />
      {overview.error && (
        <div
          role="alert"
          className="rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300"
        >
          Some records could not be loaded. Figures are unavailable until the connection is
          restored. Use refresh to try again.
        </div>
      )}
      {!overview.complete && (
        <p role="status" className="rounded-xl bg-amber-500/10 p-4 text-sm text-amber-300">
          This overview reached its record limit. The figures below are partial; a backend summary
          endpoint is needed for larger datasets.
        </p>
      )}
      <section aria-label="Business overview" className="grid gap-4 xl:grid-cols-3">
        {stats.map(({ label, value, hint, icon: Icon, color, bg }) => (
          <article key={label} className="rounded-2xl border border-border bg-card p-6">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">{label}</p>
              <span className={`rounded-xl p-2.5 ${bg} ${color}`}>
                <Icon className="size-5" />
              </span>
            </div>
            <p className="mt-6 text-3xl font-semibold tracking-tight">
              {overview.loading
                ? '—'
                : overview.error
                  ? 'Unavailable'
                  : `${!overview.complete ? '≥ ' : ''}${value}`}
            </p>
            <p className="mt-3 text-xs text-muted-foreground">{hint}</p>
          </article>
        ))}
      </section>
      <div className="grid gap-5 xl:grid-cols-[1fr_320px]">
        <SalesChart sales={overview.sales} loading={overview.loading} error={overview.error} />
        <aside className="rounded-2xl border border-blue-400/20 bg-gradient-to-br from-blue-600/20 via-card to-violet-600/10 p-6">
          <p className="text-xs font-semibold uppercase tracking-widest text-blue-400">
            Move your business forward
          </p>
          <h2 className="mt-4 text-2xl font-semibold tracking-tight">
            Everything starts with one good record.
          </h2>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            Keep sales up to date, share professional documents, and stay on top of outstanding
            payments.
          </p>
          <div className="mt-7 space-y-2">
            {[
              { href: '/dashboard/products', label: 'Manage products', icon: Package },
              { href: '/dashboard/invoices', label: 'Prepare an invoice', icon: Receipt },
              { href: '/dashboard/subscription', label: 'Explore your plan', icon: ArrowUpRight },
            ].map(({ href, label, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                className="flex items-center justify-between rounded-xl border border-border bg-background/40 px-4 py-3 text-sm hover:bg-muted"
              >
                <span className="flex gap-2">
                  <Icon className="size-4 text-blue-400" />
                  {label}
                </span>
                <ArrowRight className="size-4" />
              </Link>
            ))}
          </div>
          <p className="mt-6 text-xs text-muted-foreground">
            Your dashboard is available on every plan.
          </p>
        </aside>
      </div>
      <section className="overflow-hidden rounded-2xl border border-border bg-card">
        <div className="flex items-center justify-between border-b border-border px-6 py-5">
          <h2 className="font-semibold">Recent sales this month</h2>
          <Link href="/dashboard/sales" className="text-sm font-medium text-blue-400">
            View all sales →
          </Link>
        </div>
        <div className="overflow-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-xs text-muted-foreground">
              <tr>
                {['Sale', 'Customer', 'Status', 'Sale value', 'Balance'].map((t) => (
                  <th key={t} className="whitespace-nowrap px-6 py-4 font-medium">
                    {t}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {!overview.error &&
                overview.sales.slice(0, 8).map((s) => (
                  <tr key={s.id} className="border-t border-border">
                    <td className="px-6 py-4 font-medium">{s.sale_number}</td>
                    <td className="px-6 py-4 text-muted-foreground">
                      {s.customer
                        ? `${s.customer.first_name} ${s.customer.last_name}`
                        : 'Walk-in customer'}
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs ${s.balance_due ? 'bg-amber-500/10 text-amber-400' : 'bg-emerald-500/10 text-emerald-400'}`}
                      >
                        {s.balance_due ? 'Partial' : 'Paid'}
                      </span>
                    </td>
                    <td className="px-6 py-4">{money(s.total_amount)}</td>
                    <td className="px-6 py-4">{money(s.balance_due)}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
        {!overview.loading && !overview.sales.length && (
          <p className="px-6 py-10 text-center text-sm text-muted-foreground">
            {overview.error ? 'Sales could not be loaded.' : 'No sales recorded this month.'}
          </p>
        )}
      </section>
    </main>
  )
}

/** Owners are greeted as "Oga"; staff by their own name only. */
function greeting(role?: string, firstName?: string) {
  const name = firstName?.trim()
  if (role === 'owner') return name ? `Welcome back, Oga ${name}.` : 'Welcome back, Oga.'
  return name ? `Welcome back, ${name}.` : 'Welcome back.'
}
