'use client'
import { limitLines } from '@/components/dashboard/subscription/PlanCard'
import type { PublicPlan } from '@/lib/api/entitlements'
import { PLAN_META } from '@/lib/config/plans'
import { usePublicPlans } from '@/lib/hooks/useEntitlements'
import { formatNaira } from '@/lib/utils/Utils'
import { ArrowUpRight, Check, Clock } from 'lucide-react'
import Link from 'next/link'
import { loginForPlan } from '@/lib/safe-next'

/** Used only while the live package list loads, or if it cannot be reached. */
const FALLBACK: PublicPlan[] = (['growth', 'pro', 'custom'] as const).map((code) => ({
  code,
  name: PLAN_META[code].label,
  description: PLAN_META[code].description,
  monthly_price: PLAN_META[code].monthlyPrice * 100,
  purchasable: code !== 'custom',
  is_custom: code === 'custom',
  features: PLAN_META[code].features.map((name) => ({ key: name, name, coming_soon: false })),
  limits: {},
}))

export function PricingSection() {
  const { data } = usePublicPlans()
  const plans = (data ?? FALLBACK).filter((p) => p.purchasable || p.is_custom)

  return (
    <section id="pricing" className="relative bg-background px-5 py-24 text-foreground">
      <div className="mx-auto max-w-6xl">
        <div className="mb-14 max-w-2xl">
          <p className="text-xs font-bold tracking-[.22em] text-blue-400 uppercase">
            Simple packages. Room to grow.
          </p>
          <h2 className="mt-4 text-4xl font-semibold tracking-tight sm:text-5xl">
            Your next chapter starts here.
          </h2>
          <p className="mt-5 text-muted-foreground">
            Open your dashboard on any package. Add the tools you need as your business grows.
          </p>
        </div>
        <div className={`grid gap-5 md:grid-cols-2 ${plans.length >= 4 ? 'xl:grid-cols-4' : 'xl:grid-cols-3'}`}>
          {plans.map((plan) => (
            <article
              key={plan.code}
              className={`relative flex flex-col rounded-3xl border p-8 ${plan.code === 'growth' ? 'border-blue-400/50 bg-blue-500/10' : 'border-border bg-card'}`}
            >
              {plan.code === 'growth' && (
                <span className="mb-6 inline-block self-start rounded-full bg-blue-500 px-3 py-1 text-xs font-semibold text-white">
                  Most popular
                </span>
              )}
              <h3 className="text-xl font-semibold">{plan.name}</h3>
              <p className="mt-2 min-h-12 text-sm text-muted-foreground">{plan.description}</p>
              <p className="my-7 text-4xl font-semibold">
                {plan.is_custom ? 'Let’s talk' : formatNaira(plan.monthly_price / 100)}
                {!plan.is_custom && <span className="text-sm font-normal text-muted-foreground"> /month</span>}
              </p>
              <ul className="mb-8 flex-1 space-y-3 text-sm">
                {plan.is_custom && plan.features.length === 0 && (
                  <li className="flex gap-2">
                    <Check className="mt-0.5 size-4 shrink-0 text-blue-400" />
                    Only the features you need, at a price agreed with our team
                  </li>
                )}
                {plan.features.map((f) => (
                  <li key={f.key} className="flex gap-2">
                    {f.coming_soon ? (
                      <Clock className="mt-0.5 size-4 shrink-0 text-amber-400" />
                    ) : (
                      <Check className="mt-0.5 size-4 shrink-0 text-blue-400" />
                    )}
                    <span>
                      {f.name}
                      {f.coming_soon && <span className="ml-1 text-xs text-amber-400">(coming soon)</span>}
                    </span>
                  </li>
                ))}
                {limitLines(plan.limits).map((line) => (
                  <li key={line} className="flex gap-2">
                    <Check className="mt-0.5 size-4 shrink-0 text-blue-400" />
                    {line}
                  </li>
                ))}
              </ul>
              <Link
                href={plan.is_custom ? '/contact' : loginForPlan(plan.code)}
                className="flex items-center justify-between rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white"
              >
                {plan.is_custom ? 'Talk to our team' : `Choose ${plan.name}`}
                <ArrowUpRight className="size-4" />
              </Link>
            </article>
          ))}
        </div>
        <p className="mt-6 text-xs text-muted-foreground">
          Monthly prices in NGN. The amount shown at checkout is the amount you pay.
        </p>
      </div>
    </section>
  )
}
