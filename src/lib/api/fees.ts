import api from './client'

export interface FeeAgreement {
  id: string
  customer_id: string
  customer_name: string
  customer_phone: string | null
  customer_email: string | null
  service_name: string
  amount: number // kobo
  due_day: number
  start_month: string // YYYY-MM
  end_month: string | null
  status: 'active' | 'paused' | 'cancelled'
  remind_owner: boolean
  remind_days_before: number
  remind_customer: boolean
  notes: string | null
  outstanding: number
  overdue_bills: number
  created_at: string
  cancelled_at: string | null
}

export interface FeeBill {
  id: string
  agreement_id: string
  customer_id: string
  customer_name: string
  customer_phone: string | null
  service_name: string
  period: string // YYYY-MM
  due_date: string
  amount: number
  amount_paid: number
  outstanding: number
  status: 'paid' | 'part_paid' | 'open' | 'overdue'
  overdue: boolean
  reminders_sent: number
  last_reminded_on: string | null
}

export interface FeePayment {
  id: string
  amount: number
  method: string
  reference: string | null
  paid_on: string
  note: string | null
  reverses_id: string | null
  reversed: boolean
  recorded_by: string
  created_at: string
}

export interface FeeSummary {
  period: string
  month: {
    bills: number
    billed: number
    collected: number
    outstanding: number
    paid: number
    part_paid: number
    overdue: number
    overdue_amount: number
  }
  all_time_outstanding: number
  all_time_overdue: number
}

type Envelope<T> = { data: T; message?: string }
export type AgreementInput = Partial<{
  customer_id: string
  service_name: string
  amount: number
  due_day: number
  start_month: string
  end_month: string
  status: FeeAgreement['status']
  remind_owner: boolean
  remind_days_before: number
  remind_customer: boolean
  notes: string
}>

export const listAgreements = async (params?: { status?: string; customer_id?: string }) =>
  (await api.get<Envelope<FeeAgreement[]>>('/fees/agreements', { params })).data.data ?? []
export const getAgreement = async (id: string) =>
  (await api.get<Envelope<{ agreement: FeeAgreement; bills: FeeBill[] }>>(`/fees/agreements/${id}`)).data.data
export const createAgreement = async (body: AgreementInput) => (await api.post<Envelope<FeeAgreement>>('/fees/agreements', body)).data
export const updateAgreement = async (id: string, body: AgreementInput) =>
  (await api.patch<Envelope<FeeAgreement>>(`/fees/agreements/${id}`, body)).data
export const listBills = async (params: { period?: string; status?: string; customer_id?: string }) =>
  (await api.get<Envelope<FeeBill[]>>('/fees/bills', { params })).data.data ?? []
export const getBill = async (id: string) =>
  (await api.get<Envelope<{ bill: FeeBill; payments: FeePayment[] }>>(`/fees/bills/${id}`)).data.data
export const recordPayment = async (id: string, body: { amount: number; method: string; reference?: string; paid_on?: string; note?: string }) =>
  (await api.post<Envelope<{ bill: FeeBill; payments: FeePayment[] }>>(`/fees/bills/${id}/payments`, body)).data
export const reversePayment = async (id: string, reason: string) =>
  (await api.post<Envelope<{ bill: FeeBill; payments: FeePayment[] }>>(`/fees/payments/${id}/reverse`, { reason })).data
export const getFeeSummary = async (period?: string) =>
  (await api.get<Envelope<FeeSummary>>('/fees/summary', { params: { period } })).data.data

export const naira = (kobo: number) => `₦${(kobo / 100).toLocaleString('en-NG', { maximumFractionDigits: 2 })}`
export const monthLabel = (ym: string) =>
  new Date(`${ym}-01T12:00:00`).toLocaleDateString('en-NG', { month: 'long', year: 'numeric' })
export const BILL_STATUS: Record<FeeBill['status'], { label: string; cls: string }> = {
  paid: { label: 'Paid', cls: 'bg-emerald-500/10 text-emerald-400' },
  part_paid: { label: 'Part-paid', cls: 'bg-amber-500/10 text-amber-400' },
  open: { label: 'Not yet due', cls: 'bg-blue-500/10 text-blue-300' },
  overdue: { label: 'Overdue', cls: 'bg-red-500/10 text-red-400' },
}
