'use client'
import { useEntitlements, usePublicPlans } from '@/lib/hooks/useEntitlements'
import { Clock, LockKeyhole, PauseCircle } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

/**
 * Dashboard sections whose whole page needs a feature. Which package includes
 * the feature comes from the server, so packages can change without a
 * frontend release. This only decides what to show; the API enforces access.
 */
export const SECTION_FEATURE: Record<string, { feature: string; label: string }> = {
  invoices: { feature: 'invoices', label: 'Invoicing' },
  debts: { feature: 'debt_tracking', label: 'Debt management' },
  expenses: { feature: 'expense_tracking', label: 'Expense tracking' },
  stores: { feature: 'stores', label: 'Multiple store branches' },
  recruitment: { feature: 'recruitment', label: 'Recruitment' },
  attendance: { feature: 'attendance', label: 'Staff attendance' },
  fees: { feature: 'recurring_fees', label: 'Monthly customer fees' },
  events: { feature: 'event_tickets', label: 'Event tickets' },
}

export function PlanAccess({ children }: { children: React.ReactNode }) {
  const segment = usePathname().split('/')[2]
  const section = SECTION_FEATURE[segment]
  const ent = useEntitlements()
  const plans = usePublicPlans()

  if (!section) return <>{children}</>
  if (ent.isLoading)
    return (
      <p role="status" className="p-10 text-sm text-muted-foreground">
        Checking your package…
      </p>
    )
  if (ent.isError || !ent.entitlements)
    return (
      <div role="alert" className="m-6 rounded-2xl border border-border p-6">
        We could not check your package right now.{' '}
        <button onClick={() => void ent.refetch()} className="text-blue-400">
          Try again
        </button>
      </div>
    )
  if (ent.has(section.feature)) return <>{children}</>

  const e = ent.entitlements
  const name = ent.data?.feature_names?.[section.feature] ?? section.label

  if (ent.isSuspended(section.feature))
    return (
      <Gate icon={PauseCircle} eyebrow="Paused" title={`${name} has been paused on your account.`}>
        Please contact OgaOS support if you think this is a mistake. The rest of your dashboard is
        still available.
      </Gate>
    )
  if (ent.isComingSoon(section.feature))
    return (
      <Gate icon={Clock} eyebrow="Coming soon" title={`${name} is coming soon.`}>
        It is included in your package and will switch on automatically when it is released.
      </Gate>
    )
  if (!e.active && e.plan !== 'free')
    return (
      <Gate
        icon={LockKeyhole}
        eyebrow="Renew to continue"
        title="Your subscription has expired."
        action={{ href: '/dashboard/subscription', label: 'Renew package' }}
      >
        Renew your package to use {name.toLowerCase()} again. Your records are safe and your
        dashboard remains available.
      </Gate>
    )

  const cheapest = (plans.data ?? [])
    .filter((p) => p.purchasable && p.features.some((f) => f.key === section.feature))
    .sort((a, b) => a.monthly_price - b.monthly_price)[0]
  return (
    <Gate
      icon={LockKeyhole}
      eyebrow="More room to grow"
      title={cheapest ? `${name} is available with ${cheapest.name}.` : `${name} is not on your package.`}
      action={{ href: '/dashboard/subscription', label: 'Compare packages' }}
    >
      Your business dashboard remains available on every package. Upgrade when you are ready to use
      these additional tools.
    </Gate>
  )
}

function Gate({
  icon: Icon,
  eyebrow,
  title,
  children,
  action,
}: {
  icon: React.ElementType
  eyebrow: string
  title: string
  children: React.ReactNode
  action?: { href: string; label: string }
}) {
  return (
    <section className="m-6 mx-auto max-w-2xl rounded-3xl border border-border bg-card p-8 sm:p-12 oga-card">
      <Icon className="mb-5 size-9 text-blue-400" />
      <p className="text-xs font-semibold uppercase tracking-widest text-blue-400">{eyebrow}</p>
      <h1 className="mt-3 text-3xl font-semibold">{title}</h1>
      <p className="mt-4 text-sm leading-6 text-muted-foreground">{children}</p>
      <div className="mt-7 flex gap-3">
        {action && (
          <Link href={action.href} className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white">
            {action.label}
          </Link>
        )}
        <Link href="/dashboard" className="rounded-xl border border-border px-5 py-3 text-sm">
          Back to dashboard
        </Link>
      </div>
    </section>
  )
}
