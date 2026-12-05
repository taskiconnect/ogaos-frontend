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
  // Grace-period customers can renew even while temporary access remains.
  const currentPlanActive = isActive && subscription?.status === 'active'

  const list = (plans.data ?? (plans.isError ? FALLBACK : [])).filter((p) => p.purchasable || p.is_custom)
  const customPrice = ent.data?.is_custom ? ent.data.monthly_price : undefined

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
          <div className="flex items-center justify-center rounded-3xl border border-white/10 bg-white/2 p-10">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        ) : (
          <>
            <SubscriptionSummaryCard subscription={subscription} />

            <div>
              <h2 className="mb-4 text-lg font-semibold text-white">Available packages</h2>
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
                {list.map((p) => (
                  <PlanCard
                    key={p.code}
                    plan={p}
                    popular={p.code === 'growth'}
                    currentPlan={subscription?.plan}
                    currentPlanActive={currentPlanActive}
                    customMonthlyPrice={p.is_custom ? customPrice : undefined}
                    onSelect={goToCheckout}
                  />
                ))}
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  )
}
