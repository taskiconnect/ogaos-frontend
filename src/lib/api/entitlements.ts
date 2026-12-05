// Packages, features and per-business access (backend: internal/entitlement).
// The backend enforces access on every request; the frontend uses this data
// only to decide what to show.
import admin from './adminClient'
import api from './client'

export type Kobo = number

export interface Entitlements {
  plan: string
  effective_plan: string
  status: string
  active: boolean
  current_period_end: string | null
  features: Record<string, boolean>
  limits: Record<string, number> // -1 = unlimited
  coming_soon: string[] | null
  suspended: string[] | null
}

export interface MyEntitlements {
  entitlements: Entitlements
  plan_name: string
  is_custom: boolean
  monthly_price: Kobo
  feature_names: Record<string, string>
}

export interface PublicPlanFeature {
  key: string
  name: string
  coming_soon: boolean
}

export interface PublicPlan {
  code: string
  name: string
  description: string
  monthly_price: Kobo
  purchasable: boolean
  is_custom: boolean
  features: PublicPlanFeature[]
  limits: Record<string, number>
}

export interface CatalogFeature {
  key: string
  name: string
  description: string
  category: string
  kind: 'feature' | 'limit'
  status: 'available' | 'coming_soon' | 'retired'
  addon_monthly_price: Kobo | null
  sort_order: number
}

export interface CatalogPlan {
  code: string
  name: string
  description: string
  monthly_price: Kobo
  is_public: boolean
  is_custom: boolean
  grace_days: number
  sort_order: number
  includes: Record<string, number | null>
}

export interface Catalog {
  features: CatalogFeature[]
  plans: CatalogPlan[]
}

export interface Override {
  feature_key: string
  enabled: boolean
  suspended: boolean
  limit_value: number | null
  monthly_price: Kobo | null
  note: string
}

export interface BusinessEntitlementsView {
  business_id: string
  plan: string
  plan_name: string
  status: string
  current_period_start: string | null
  current_period_end: string | null
  billing_period_months: number
  custom_monthly_price: Kobo | null
  monthly_price: Kobo
  computed_feature_sum: Kobo
  period_total: Kobo
  entitlements: Entitlements
  overrides: Override[]
}

export interface AuditEntry {
  id: string
  plan_code: string | null
  actor_type: 'admin' | 'system' | 'business'
  actor_id: string | null
  actor_name: string | null
  action: string
  reason: string
  before: unknown
  after: unknown
  created_at: string
}

export interface CustomItem {
  feature_key: string
  limit_value: number | null
  monthly_price: Kobo | null
}

type Ok<T> = { data: T; message?: string }

export const koboToNaira = (k: Kobo) => Math.round(k) / 100
export const nairaToKobo = (n: number) => Math.round(n * 100)

// ── Business ────────────────────────────────────────────────────────────────
export async function getMyEntitlements() {
  return (await api.get<Ok<MyEntitlements>>('/subscriptions/entitlements')).data.data
}

export async function getPublicPlans() {
  return (await api.get<Ok<PublicPlan[]>>('/public/plans')).data.data ?? []
}

// ── Admin ───────────────────────────────────────────────────────────────────
export async function getCatalog() {
  return (await admin.get<Ok<Catalog>>('/api/admin/catalog')).data.data
}
export async function getCatalogHistory() {
  return (await admin.get<Ok<AuditEntry[]>>('/api/admin/catalog/history')).data.data ?? []
}
export async function updateCatalogFeature(
  key: string,
  patch: Partial<Pick<CatalogFeature, 'name' | 'description' | 'status'>> & {
    addon_monthly_price?: Kobo // -1 clears
    reason: string
  },
) {
  return (await admin.patch<Ok<CatalogFeature>>(`/api/admin/catalog/features/${encodeURIComponent(key)}`, patch)).data
}
export async function updateCatalogPlan(
  code: string,
  patch: Partial<Pick<CatalogPlan, 'name' | 'description' | 'monthly_price' | 'is_public' | 'grace_days'>> & {
    reason: string
  },
) {
  return (await admin.patch<Ok<Catalog>>(`/api/admin/catalog/plans/${encodeURIComponent(code)}`, patch)).data
}
export async function setPlanEntitlements(
  code: string,
  items: { feature_key: string; limit_value: number | null }[],
  reason: string,
) {
  return (
    await admin.put<Ok<Catalog>>(`/api/admin/catalog/plans/${encodeURIComponent(code)}/entitlements`, {
      items,
      reason,
    })
  ).data
}
export async function getBusinessEntitlements(id: string) {
  return (await admin.get<Ok<BusinessEntitlementsView>>(`/api/admin/businesses/${id}/entitlements`)).data.data
}
export async function getBusinessSubscriptionHistory(id: string) {
  return (await admin.get<Ok<AuditEntry[]>>(`/api/admin/businesses/${id}/subscription-history`)).data.data ?? []
}
export async function configureCustomSubscription(
  id: string,
  body: {
    items: CustomItem[]
    monthly_price: Kobo | null
    period_months: number
    activate_now: boolean
    reason: string
  },
) {
  return (await admin.put<Ok<BusinessEntitlementsView>>(`/api/admin/businesses/${id}/custom-subscription`, body)).data
}
export async function setBusinessFeatureState(id: string, key: string, suspended: boolean, reason: string) {
  return (
    await admin.patch<Ok<BusinessEntitlementsView>>(
      `/api/admin/businesses/${id}/features/${encodeURIComponent(key)}`,
      { suspended, reason },
    )
  ).data
}

/** Human wording for a limit value. */
export function limitText(v: number | null | undefined) {
  if (v === undefined) return '—'
  if (v === null || v === -1) return 'Unlimited'
  return String(v)
}
