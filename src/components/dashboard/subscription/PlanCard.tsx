'use client'

import type { PublicPlan } from '@/lib/api/entitlements'
import { cn } from '@/lib/utils'
import { formatNaira } from '@/lib/utils/Utils'
import { Check, Clock } from 'lucide-react'

interface Props {
  plan: PublicPlan
  popular?: boolean
  currentPlan?: string
  currentPlanActive: boolean
  /** For a Custom package already configured for this business (kobo). */
  customMonthlyPrice?: number
  onSelect?: (code: string) => void
}

const LIMIT_WORDS: Record<string, [string, string]> = {
  'limit.staff': ['staff account', 'staff accounts'],
  'limit.stores': ['store branch', 'store branches'],
  'limit.products': ['product', 'products'],
  'limit.customers': ['customer', 'customers'],
}

/** Plain-language lines for a package's limits. */
export function limitLines(limits: Record<string, number>): string[] {
  const out: string[] = []
  if (limits['limit.sales_per_month'] !== undefined && limits['limit.sales_per_month'] !== -1)
    out.push(`Up to ${limits['limit.sales_per_month']} sales per month`)
  if (limits['limit.products_per_month'] !== undefined && limits['limit.products_per_month'] !== -1)
    out.push(`Up to ${limits['limit.products_per_month']} new products per month`)
  for (const [key, [one, many]] of Object.entries(LIMIT_WORDS)) {
    const v = limits[key]
    if (v === undefined || v === 0) continue
    out.push(v === -1 ? `Unlimited ${many}` : `Up to ${v} ${v === 1 ? one : many}`)
  }
  return out
}

export default function PlanCard({
  plan,
  popular,
  currentPlan,
  currentPlanActive,
  customMonthlyPrice,
  onSelect,
}: Props) {
  const isSamePlan = currentPlan === plan.code
  const isCurrent = isSamePlan && currentPlanActive
  const customReady = plan.is_custom && isSamePlan && !!customMonthlyPrice
  const canBuy = plan.purchasable || customReady
  const price = plan.is_custom ? customMonthlyPrice : plan.monthly_price

  // A paid package can be renewed early; renewal adds to the current period.
  const cta =
    isSamePlan && canBuy
      ? `Renew ${plan.name}`
      : isCurrent
        ? 'Current package'
        : plan.is_custom
          ? 'Talk to our team'
          : `Choose ${plan.name}`
  const disabled = isCurrent && !canBuy

  return (
    <div
      className={cn(
        'relative flex flex-col rounded-3xl border p-6 bg-white/2 backdrop-blur-xl transition-all oga-card',
        'border-white/10 hover:border-white/20 hover:bg-white/4',
        popular && 'ring-1 ring-primary/30',
        isCurrent && 'border-primary/40',
      )}
    >
      {popular && (
        <div className="absolute -top-3 right-5 rounded-full bg-primary px-3 py-1 text-[10px] font-bold uppercase text-white">
          Popular
        </div>
      )}

      <div className="mb-5">
        <h3 className="text-xl font-bold text-white">{plan.name}</h3>
        <p className="mt-1 text-sm text-gray-400">{plan.description}</p>
      </div>

      <div className="mb-6">
        <p className="text-4xl font-extrabold text-white">
          {price ? formatNaira(price / 100) : plan.is_custom ? 'Custom' : formatNaira(0)}
          {!!price && <span className="ml-1 text-base text-gray-500">/month</span>}
        </p>
      </div>

      <ul className="mb-6 flex-1 space-y-3">
        {plan.is_custom && plan.features.length === 0 && (
          <li className="flex items-start gap-3 text-sm text-gray-200">
            <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
            <span>Only the features your business needs, at a price agreed with our team</span>
          </li>
        )}
        {plan.features.map((f) => (
          <li key={f.key} className="flex items-start gap-3 text-sm text-gray-200">
            {f.coming_soon ? (
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
            ) : (
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
            )}
            <span>
              {f.name}
              {f.coming_soon && <span className="ml-1 text-xs text-amber-400">(coming soon)</span>}
            </span>
          </li>
        ))}
        {limitLines(plan.limits).map((line) => (
          <li key={line} className="flex items-start gap-3 text-sm text-gray-200">
            <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
            <span>{line}</span>
          </li>
        ))}
      </ul>

      <button
        type="button"
        disabled={disabled}
        onClick={() => onSelect?.(plan.code)}
        className={cn(
          'h-11 w-full rounded-xl text-sm font-semibold transition-all',
          disabled
            ? 'cursor-not-allowed border border-white/10 bg-white/5 text-gray-500'
            : 'border border-white/10 bg-white/5 text-gray-200 hover:bg-white/10',
        )}
      >
        {cta}
      </button>
    </div>
  )
}
