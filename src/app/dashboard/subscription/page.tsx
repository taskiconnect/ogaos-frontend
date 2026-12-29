'use client'

export const dynamic = 'force-dynamic'

import PlanCard from '@/components/dashboard/subscription/PlanCard'
import SubscriptionSummaryCard from '@/components/dashboard/subscription/SubscriptionSummaryCard'
import type { PublicPlan } from '@/lib/api/entitlements'
import { PLAN_META } from '@/lib/config/plans'
import { useEntitlements, usePublicPlans } from '@/lib/hooks/useEntitlements'
import { useSubscription } from '@/lib/hooks/useSubscription'
import { Loader2 } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'

/** Shown only if the live package list cannot be loaded. */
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

export default function SubscriptionPage() {
  const { subscription, isLoading, isActive } = useSubscription()
  const plans = usePublicPlans()
  const ent = useEntitlements()
  const router = useRouter()
  // A package picked on the pricing page arrives as ?plan=pro.
  const [picked, setPicked] = useState<string | null>(null)
  useEffect(() => {
    setPicked(new URLSearchParams(window.location.search).get('plan'))
  }, [])
  // Grace-period customers can renew even while temporary access remains.
  const currentPlanActive = isActive && subscription?.status === 'active'

  const list = (plans.data ?? (plans.isError ? FALLBACK : [])).filter((p) => p.purchasable || p.is_custom)
  const customPrice = ent.data?.is_custom ? ent.data.monthly_price : undefined
  const pickedPlan = list.find((p) => p.code === picked && !p.is_custom)

  useEffect(() => {
    if (pickedPlan) document.getElementById(`plan-${pickedPlan.code}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }, [pickedPlan])

  const goToCheckout = (code: string) => {
    const plan = list.find((p) => p.code === code)
    if (!plan) return
    if (plan.is_custom && !customPrice) {
      router.push('/contact')
      return
    }
    router.push(`/dashboard/subscription/checkout?plan=${encodeURIComponent(code)}&period=1`)
  }

  return (
    <div className="min-h-screen bg-background text-white">
      <main className="space-y-6 p-4 pb-20 sm:p-6 lg:p-10">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Subscription</h1>
          <p className="mt-1 text-sm text-gray-400">Manage billing, package upgrades and feature access.</p>
        </div>

        {isLoading || plans.isLoading ? (
          <div className="flex items-center justify-center rounded-3xl border border-white/10 bg-white/2 p-10 oga-card">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        ) : (
          <>
            <SubscriptionSummaryCard subscription={subscription} />

            {pickedPlan && (
              <div className="flex flex-col gap-3 rounded-2xl border border-primary/40 bg-primary/10 p-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm text-gray-200">
                  You picked <strong className="text-white">{pickedPlan.name}</strong>. Check what it includes below, then continue to payment.
                </p>
                <button
                  type="button"
                  onClick={() => goToCheckout(pickedPlan.code)}
                  className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-xl bg-primary px-5 text-sm font-semibold text-white hover:bg-primary/90"
                >
                  Continue with {pickedPlan.name}
                </button>
              </div>
            )}

            <div>
              <h2 className="mb-4 text-lg font-semibold text-white">Available packages</h2>
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
                {list.map((p) => (
                  <div
                    key={p.code}
                    id={`plan-${p.code}`}
                    className={pickedPlan?.code === p.code ? 'rounded-3xl ring-2 ring-primary ring-offset-2 ring-offset-background' : undefined}
                  >
                  <PlanCard
                    plan={p}
                    popular={p.code === 'growth'}
                    currentPlan={subscription?.plan}
                    currentPlanActive={currentPlanActive}
                    customMonthlyPrice={p.is_custom ? customPrice : undefined}
                    onSelect={goToCheckout}
                  />
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  )
}
