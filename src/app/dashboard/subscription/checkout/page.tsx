'use client'

export const dynamic = 'force-dynamic'

import CouponBox from '@/components/dashboard/subscription/CouponBox'
import { initiateSubscription } from '@/lib/api/subscription'
import type { CouponValidationData, SubscriptionPlan } from '@/lib/api/types'
import { useEntitlements, usePublicPlans } from '@/lib/hooks/useEntitlements'
import { BILLING_OPTIONS, formatNaira } from '@/lib/utils/Utils'
import { Loader2 } from 'lucide-react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useMemo, useState } from 'react'
import { toast } from 'sonner'

export default function SubscriptionCheckoutPage() {
  const params = useSearchParams()
  const router = useRouter()
  const plans = usePublicPlans()
  const ent = useEntitlements()

  const requestedPlan = params.get('plan') ?? 'growth'
  const requestedPeriod = Number(params.get('period') || '1')
  const initialPeriod = BILLING_OPTIONS.some(option => option.value === requestedPeriod) ? requestedPeriod : 1

  const [periodMonths, setPeriodMonths] = useState(initialPeriod)
  const [couponCode, setCouponCode] = useState('')
  const [couponData, setCouponData] = useState<CouponValidationData | null>(null)
  const [loading, setLoading] = useState(false)

  // Prices come from the server; the backend charges its own figure, so this
  // display can never under- or over-charge.
  const selected = plans.data?.find((p) => p.code === requestedPlan && (p.purchasable || p.is_custom))
  const isCustom = !!selected?.is_custom
  const customReady = isCustom && ent.data?.is_custom && (ent.data?.monthly_price ?? 0) > 0
  const monthlyKobo = isCustom ? (customReady ? ent.data!.monthly_price : 0) : (selected?.monthly_price ?? 0)
  const plan = (selected?.code ?? requestedPlan) as SubscriptionPlan
  const meta = { label: selected?.name ?? 'Package', description: selected?.description ?? '' }
  const originalAmount = useMemo(() => (monthlyKobo / 100) * periodMonths, [monthlyKobo, periodMonths])
  const finalAmount = couponData?.final_amount ?? originalAmount
  const unavailable = !plans.isLoading && !ent.isLoading && (!selected || (isCustom && !customReady))

  const handleProceed = async () => {
    if (loading) return
    setLoading(true)
    try {
      const res = await initiateSubscription({
        plan,
        period_months: periodMonths,
        coupon_code: couponCode || undefined,
      })

      if (res.data.activated) {
        toast.success(res.data.message ?? 'Subscription activated successfully')
        router.push('/dashboard/subscription/success')
        return
      }

      if (res.data.paystack_authorization_url) {
        window.location.href = res.data.paystack_authorization_url
        return
      }

      toast.error('Unable to start payment')
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? 'Could not initiate subscription')
    } finally {
      setLoading(false)
    }
  }

  if (plans.isLoading || ent.isLoading)
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    )

  if (unavailable)
    return (
      <div className="mx-auto max-w-xl p-10 text-center text-white">
        <h1 className="text-2xl font-bold">This package is not available to buy</h1>
        <p className="mt-2 text-sm text-gray-400">
          {isCustom
            ? 'Custom packages are arranged by our team. Contact us and we will set yours up.'
            : 'Please choose a package from your subscription page.'}
        </p>
        <button
          onClick={() => router.push(isCustom ? '/contact' : '/dashboard/subscription')}
          className="mt-6 rounded-xl bg-primary px-6 py-2.5 text-sm font-semibold text-white"
        >
          {isCustom ? 'Contact us' : 'See packages'}
        </button>
      </div>
    )

  return (
    <div className="min-h-screen bg-background text-white">
      <div className="">
        <main className="p-4 sm:p-6 lg:p-10 space-y-6 pb-20 max-w-5xl">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Checkout</h1>
            <p className="text-sm text-gray-400 mt-1">
              Choose a billing period, apply a coupon, and continue to secure payment.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
            <div className="lg:col-span-3 space-y-5">
              <div className="rounded-3xl border border-white/10 bg-white/2 p-6 space-y-5 oga-card">
                <div>
                  <p className="text-xs uppercase tracking-wider text-gray-500 font-semibold">
                    Selected package
                  </p>
                  <h2 className="text-2xl font-bold text-white mt-2">{meta.label}</h2>
                  <p className="text-sm text-gray-400 mt-1">{meta.description}</p>
                </div>

                <div>
                  <label className="block text-xs uppercase tracking-wider text-gray-500 font-semibold mb-2">
                    Billing Period
                  </label>
                  <select
                    value={periodMonths}
                    onChange={(e) => {
                      const months = Number(e.target.value)
                      setPeriodMonths(months)
                      setCouponData(null)
                      setCouponCode('')
                    }}
                    className="w-full h-11 px-4 rounded-xl bg-white/5 border border-white/10 text-white focus:outline-none focus:border-primary/40"
                  >
                    {BILLING_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value} className="bg-[#0a0a0f]">
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <CouponBox
                plan={plan}
                periodMonths={periodMonths}
                originalAmount={originalAmount}
                onValidated={(data, code) => {
                  setCouponData(data)
                  setCouponCode(code)
                }}
              />
            </div>

            <div className="lg:col-span-2">
              <div className="rounded-3xl border border-white/10 bg-white/2 p-6 space-y-4 sticky top-24 oga-card">
                <h3 className="text-lg font-semibold text-white">Order Summary</h3>

                <div className="space-y-3 text-sm">
                  <div className="flex items-center justify-between text-gray-400">
                    <span>Package</span>
                    <span className="text-white font-medium">{meta.label}</span>
                  </div>
                  <div className="flex items-center justify-between text-gray-400">
                    <span>Period</span>
                    <span className="text-white font-medium">{periodMonths} month(s)</span>
                  </div>
                  <div className="flex items-center justify-between text-gray-400">
                    <span>Original Amount</span>
                    <span className="text-white font-medium">{formatNaira(originalAmount)}</span>
                  </div>

                  {couponData && (
                    <div className="flex items-center justify-between text-emerald-400">
                      <span>Discount</span>
                      <span className="font-semibold">
                        - {formatNaira(couponData.discount_amount)}
                      </span>
                    </div>
                  )}
                </div>

                <div className="border-t border-white/10 pt-4 flex items-center justify-between">
                  <span className="text-sm text-gray-400">Total Payable</span>
                  <span className="text-2xl font-bold text-white">{formatNaira(finalAmount)}</span>
                </div>

                <button
                  onClick={handleProceed}
                  disabled={loading}
                  className="w-full h-12 rounded-xl text-sm font-semibold text-white disabled:opacity-60"
                  style={{ background: 'linear-gradient(135deg, #002b9d 0%, #3f9af5 100%)' }}
                >
                  {loading
                    ? 'Processing…'
                    : finalAmount === 0
                      ? 'Activate Now'
                      : 'Proceed to Paystack'}
                </button>

                <button
                  onClick={() => router.push('/dashboard/subscription')}
                  className="w-full h-11 rounded-xl border border-white/10 bg-white/5 text-sm font-semibold text-gray-300 hover:bg-white/10"
                >
                  Back
                </button>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}
