// Weekly and monthly business summaries (backend: internal/reports).
import api from './client'

export type Kobo = number

export interface ReportItem {
  id: string
  period_type: 'weekly' | 'monthly'
  period_start: string
  period_end: string
  label: string
  sales_total: Kobo
  sales_count: number
  previous_sales_total: Kobo
  is_final: boolean
  seen: boolean
  generated_at: string
}

export interface ReportData {
  version: number
  business: { name: string; logo_url: string | null }
  period: {
    type: 'weekly' | 'monthly'
    start: string
    end: string
    label: string
    previous: string
    final: boolean
    as_of: string
    time_zone: string
  }
  sales: { count: number; total: Kobo; collected: Kobo; outstanding: Kobo; average: Kobo; cancelled_count: number }
  previous_sales: { count: number; total: Kobo }
  payment_methods: { method: string; count: number; total: Kobo }[]
  days: { date: string; count: number; total: Kobo }[]
  top_products: { name: string; quantity: number; total: Kobo }[]
  top_customers: { name: string; orders: number; total: Kobo }[]
  staff: { name: string; count: number; total: Kobo }[]
  expenses: { total: Kobo; count: number; previous_total: Kobo; categories: { category: string; total: Kobo }[] }
  profit: { cost_of_goods: Kobo; gross_profit: Kobo; net_profit: Kobo; cost_coverage_pct: number }
  customers: { new: number; active: number }
  invoices: { issued_count: number; issued_total: Kobo; payments_received: Kobo; outstanding: Kobo; overdue_count: number }
  debts: { owed_to_you: Kobo; you_owe: Kobo; collected: Kobo; overdue_to_you: Kobo }
  inventory: { low_stock: { name: string; stock: number; threshold: number }[]; out_of_stock: number }
  highlights: string[]
}

export interface Report {
  id: string
  is_final: boolean
  generated_at: string
  data: ReportData
}

type Ok<T> = { data: T }

export async function listReports(type?: 'weekly' | 'monthly') {
  return (await api.get<Ok<ReportItem[]>>('/reports', { params: type ? { type } : undefined })).data.data ?? []
}
export async function latestUnseenReport() {
  return (await api.get<Ok<ReportItem | null>>('/reports/latest-unseen')).data.data ?? null
}
export async function getReport(id: string) {
  return (await api.get<Ok<Report>>(`/reports/${encodeURIComponent(id)}`)).data.data
}
export async function markReportSeen(id: string) {
  await api.post(`/reports/${encodeURIComponent(id)}/seen`)
}

/** Percentage change, or null when there is nothing to compare with. */
export function changePct(cur: number, prev: number): number | null {
  if (prev <= 0) return null
  return Math.round(((cur - prev) / prev) * 100)
}

export const naira = (kobo: number) =>
  `₦${Math.round(kobo / 100).toLocaleString('en-NG')}`

export function methodLabel(m: string) {
  const map: Record<string, string> = {
    cash: 'Cash',
    transfer: 'Bank transfer',
    bank_transfer: 'Bank transfer',
    card: 'Card',
    pos: 'POS',
    ussd: 'USSD',
    other: 'Other',
  }
  return map[m] ?? m.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase())
}
