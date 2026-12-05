'use client'
import { getMyEntitlements, getPublicPlans } from '@/lib/api/entitlements'
import { useAuthStore } from '@/stores/authStore'
import { useQuery } from '@tanstack/react-query'

/** What the signed-in business can use. Display only; the API enforces access. */
export function useEntitlements() {
  const authenticated = useAuthStore((s) => s.isAuthenticated)
  const q = useQuery({
    queryKey: ['entitlements'],
    queryFn: getMyEntitlements,
    enabled: authenticated,
    staleTime: 60_000,
    refetchOnWindowFocus: true,
  })
  const e = q.data?.entitlements
  return {
    ...q,
    data: q.data,
    entitlements: e,
    has: (feature: string) => !!e?.features?.[feature],
    isSuspended: (feature: string) => !!e?.suspended?.includes(feature),
    isComingSoon: (feature: string) => !!e?.coming_soon?.includes(feature),
  }
}

/** Packages offered at checkout, with prices from the server. */
export function usePublicPlans() {
  return useQuery({ queryKey: ['public-plans'], queryFn: getPublicPlans, staleTime: 5 * 60_000 })
}
