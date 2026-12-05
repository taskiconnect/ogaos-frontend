// Fallback copy for packages, used only until the live package list loads
// from the API (GET /api/public/plans). Prices and features shown to customers
// come from the server; edit packages in Admin → Packages, not here.
import type { SubscriptionPlan } from '@/lib/api/types'
export const PLAN_META: Record<
  SubscriptionPlan,
  {
    label: string
    monthlyPrice: number
    description: string
    features: string[]
    cta: string
    popular?: boolean
  }
> = {
  free: {
    label: 'Free',
    monthlyPrice: 0,
    description:
      'For businesses starting out with basic catalogue access and limited monthly usage',
    features: [
      'Digital store catalogue',
      'Up to 5 sales per month',
      'Up to 5 products per month',
      'Business dashboard included',
    ],
    cta: 'Current Plan',
  },
  growth: {
    label: 'Growth',
    monthlyPrice: 1850,
    description: 'For growing businesses that need day-to-day operations tools',
    features: [
      'Unlimited sales',
      'Up to 100 products',
      'Invoices',
      'Debt tracking',
      'Customers',
      'Ledger',
      'Up to 5 staff accounts',
    ],
    cta: 'Choose Growth',
    popular: true,
  },
  pro: {
    label: 'Pro',
    monthlyPrice: 4500,
    description: 'For advanced businesses that need more power, branches, and admin tools',
    features: [
      'Everything in Growth',
      'Recruitment & job postings',
      'Multiple store branches',
      'Expense tracking',
      'Business identity / KYC',
      'Public business profile',
      'Custom domain',
      'Unlimited products and customers',
      'Up to 10 staff accounts',
      'Priority support',
    ],
    cta: 'Choose Pro',
  },
  premium: {
    label: 'Premium',
    monthlyPrice: 6500,
    description: 'The complete OgaOS experience, including every new feature',
    features: ['Everything in Pro', 'Every new feature as it is released', 'Unlimited staff, stores, products and customers'],
    cta: 'Choose Premium',
  },
  custom: {
    label: 'Custom',
    monthlyPrice: 0,
    description: 'For businesses that need tailored pricing and flexible limits',
    features: ['Only the features you need', 'A price agreed with our team', 'Limits set for your business'],
    cta: 'Contact Sales',
  },
}

export const BILLING_OPTIONS = [
  { label: '1 Month', value: 1 },
  { label: '3 Months', value: 3 },
  { label: '6 Months', value: 6 },
  { label: '12 Months', value: 12 },
]

/** Total plan price in naira */
export function getPlanTotal(plan: SubscriptionPlan, periodMonths: number): number {
  const monthly = PLAN_META[plan]?.monthlyPrice ?? 0
  return monthly * periodMonths
}
