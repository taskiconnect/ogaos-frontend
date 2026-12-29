// Dashboard home numbers and the monthly report (backend: internal/insights).
import api from './client'

type Ok<T> = { data: T }
export type Kobo = number
export type Range = 'today' | 'week' | 'month'

export interface Totals {
  sales: Kobo
  sales_count: number
  collected: Kobo
  cost_of_goods: Kobo
  gross_profit: Kobo
  expenses: Kobo
  net_profit: Kobo
  average_sale: Kobo
  cost_coverage_pct: number
}
export interface Point { label: string; key: string; total: Kobo; count: number }
export interface ProductTotal { name: string; quantity: number; total: Kobo }
export interface Attention { kind: 'low_stock' | 'overdue_invoices' | 'fees_due' | 'debts_overdue'; count: number; amount: Kobo; names?: string }
export interface Insight { kind: 'stock_runout'; product: string; stock: number; per_day: string; days_left: number }

export interface Overview {
  range: Range
  start: string
  end: string
  compare_label: string
  current: Totals
  previous: Totals
  owed_to_you: Kobo
  owing_customers: number
  series: Point[]
  top_products: ProductTotal[]
  attention: Attention[]
  insight: Insight | null
  finances: boolean
}

export interface Share { name: string; total: Kobo; count: number }
export interface MonthRow { month: number; name: string; totals: Totals; final: boolean; future: boolean }
export interface Monthly {
  year: number
  months: MonthRow[]
  year_totals: Totals
  years: number[]
  detail: {
    month: number
    days: number
    days_so_far: number
    stores: Share[]
    payment_methods: Share[]
    top_products: ProductTotal[]
    best_day: Point | null
    biggest_expense: Share | null
    new_customers: number
  }
}

export async function getOverview(range: Range, storeId?: string) {
  return (await api.get<Ok<Overview>>('/insights/overview', { params: { range, store_id: storeId || undefined } })).data.data
}
export async function getMonthly(year: number, month: number, storeId?: string) {
  return (await api.get<Ok<Monthly>>('/insights/monthly', { params: { year, month, store_id: storeId || undefined } })).data.data
}

/** Percentage change, or null when there is nothing to compare with. */
export function change(cur: number, prev: number): number | null {
  if (!prev) return cur ? null : 0
  return ((cur - prev) / Math.abs(prev)) * 100
}
