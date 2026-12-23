// Affiliate programme API. Affiliates sign in with an http-only cookie that
// the browser sends to /api/affiliate only; nothing about the session is
// visible to page scripts.

export class AffiliateError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

async function call<T>(path: string, init?: { method?: string; body?: unknown }): Promise<T> {
  const res = await fetch(`/api/affiliate/${path}`, {
    method: init?.method ?? 'GET',
    credentials: 'same-origin',
    headers: init?.body ? { 'Content-Type': 'application/json' } : undefined,
    body: init?.body ? JSON.stringify(init.body) : undefined,
    cache: 'no-store',
  })
  const json = await res.json().catch(() => ({}))
  if (!res.ok) throw new AffiliateError(json?.message || 'Something went wrong. Please try again.', res.status)
  return json?.data as T
}

// ─── Programme facts shown on the public page and dashboard ───────────────────

export const CHANNELS: { value: string; label: string }[] = [
  { value: 'whatsapp', label: 'WhatsApp' },
  { value: 'instagram', label: 'Instagram' },
  { value: 'tiktok', label: 'TikTok' },
  { value: 'x', label: 'X (Twitter)' },
  { value: 'facebook', label: 'Facebook' },
  { value: 'youtube', label: 'YouTube' },
  { value: 'linkedin', label: 'LinkedIn' },
  { value: 'blog', label: 'Blog or website' },
  { value: 'in_person', label: 'In person (markets, shops, associations)' },
  { value: 'community', label: 'Business groups and communities' },
  { value: 'other', label: 'Other' },
]

export const AUDIENCES: { value: string; label: string }[] = [
  { value: 'under_500', label: 'Fewer than 500 people' },
  { value: '500_5k', label: '500 to 5,000 people' },
  { value: '5k_50k', label: '5,000 to 50,000 people' },
  { value: 'over_50k', label: 'More than 50,000 people' },
]

export const STATES = [
  'Abia', 'Adamawa', 'Akwa Ibom', 'Anambra', 'Bauchi', 'Bayelsa', 'Benue', 'Borno', 'Cross River', 'Delta',
  'Ebonyi', 'Edo', 'Ekiti', 'Enugu', 'FCT Abuja', 'Gombe', 'Imo', 'Jigawa', 'Kaduna', 'Kano', 'Katsina',
  'Kebbi', 'Kogi', 'Kwara', 'Lagos', 'Nasarawa', 'Niger', 'Ogun', 'Ondo', 'Osun', 'Oyo', 'Plateau',
  'Rivers', 'Sokoto', 'Taraba', 'Yobe', 'Zamfara',
]

export const naira = (kobo: number) =>
  '₦' + (kobo / 100).toLocaleString('en-NG', { minimumFractionDigits: kobo % 100 ? 2 : 0, maximumFractionDigits: 2 })

export const percent = (bps: number) => `${(bps / 100).toLocaleString('en-NG', { maximumFractionDigits: 2 })}%`

export const shortDate = (iso: string | null | undefined) =>
  iso
    ? new Intl.DateTimeFormat('en-NG', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Africa/Lagos' }).format(new Date(iso))
    : '—'

// ─── Types ────────────────────────────────────────────────────────────────────

export type ApplyInput = {
  first_name: string
  last_name: string
  email: string
  phone: string
  state: string
  city: string
  channels: string[]
  audience: string
  social_links: string
  motivation: string
  agree: boolean
}

export type InviteInfo = {
  first_name: string
  email: string
  first_setup: boolean
  phone: string
  state: string
  city: string
  address: string
}

export type Me = {
  id: string
  first_name: string
  last_name: string
  email: string
  phone: string
  state: string
  city: string
  address: string
  social_links: string
  code: string
  link: string
  commission_rate_bps: number
  first_payment_only: boolean
  commission_months: number
  hold_days: number
  min_payout: number
  bank_name: string
  account_number: string
  account_name: string
  bank_ready: boolean
  approved_at: string | null
}

export type Balance = { pending: number; available: number; held: number; paid: number; in_payment: number }

export type Stats = {
  clicks_30d: number
  clicks: number
  signups: number
  paying: number
  balance: Balance
  months: { month: string; clicks: number; signups: number; earned: number }[]
}

export type Referral = {
  business_id: string
  name: string
  joined_at: string
  plan: string
  plan_status: string
  earned: number
  last_paid_at: string | null
  flag?: string
}

export type CommissionStatus = 'pending' | 'available' | 'held' | 'cancelled' | 'in_payment' | 'paid'

export type Commission = {
  id: string
  business_name: string
  plan: string
  payment_amount: number
  rate_bps: number
  amount: number
  status: CommissionStatus
  available_at: string
  note: string
  created_at: string
}

export type Payout = {
  id: string
  amount: number
  status: 'processing' | 'paid' | 'failed'
  bank_name: string
  account_number: string
  account_name: string
  failure_reason: string
  created_at: string
  paid_at: string | null
  affiliate_name?: string
}

export type Bank = { name: string; code: string }

// ─── Public and sign-in ───────────────────────────────────────────────────────

export const apply = (input: ApplyInput) => call<{ message: string }>('apply', { method: 'POST', body: input })
export const inviteInfo = (token: string) => call<InviteInfo>(`auth/invite?token=${encodeURIComponent(token)}`)
export const setup = (input: {
  token: string
  password: string
  phone?: string
  state?: string
  city?: string
  address?: string
  agree?: boolean
}) => call<null>('auth/setup', { method: 'POST', body: input })
export const login = (email: string, password: string) => call<null>('auth/login', { method: 'POST', body: { email, password } })
export const forgot = (email: string) => call<{ message: string }>('auth/forgot', { method: 'POST', body: { email } })
export const logout = () => call<null>('auth/logout', { method: 'POST', body: {} })
export const recordClick = (code: string) => call<null>('click', { method: 'POST', body: { code } })

// ─── Signed in ────────────────────────────────────────────────────────────────

export const me = () => call<Me>('me')
export const updateProfile = (input: { phone: string; state: string; city: string; address: string; social_links: string }) =>
  call<null>('me', { method: 'PATCH', body: input })
export const changePassword = (current_password: string, new_password: string) =>
  call<null>('password', { method: 'POST', body: { current_password, new_password } })
export const stats = () => call<Stats>('stats')
export const referrals = async () => (await call<Referral[] | null>('referrals')) ?? []
export const commissions = async () => (await call<Commission[] | null>('commissions')) ?? []
export const payouts = async () => (await call<Payout[] | null>('payouts')) ?? []
export const banks = async () => (await call<Bank[] | null>('banks')) ?? []
export const resolveBank = (bank_code: string, account_number: string) =>
  call<{ account_name: string }>('bank/resolve', { method: 'POST', body: { bank_code, account_number } })
export const saveBank = (bank_code: string, account_number: string, password: string) =>
  call<null>('bank', { method: 'PUT', body: { bank_code, account_number, password } })

// ─── Referral links ───────────────────────────────────────────────────────────

const REF_KEY = 'oga_ref'
const REF_DAYS = 60
const CODE = /^[A-Z0-9]{4,16}$/

/** Remembers an affiliate code from a link for 60 days. The first link wins. */
export function rememberReferral(raw: string): boolean {
  const code = raw.trim().toUpperCase()
  if (!CODE.test(code)) return false
  try {
    const current = storedReferral()
    if (current) return false
    localStorage.setItem(REF_KEY, JSON.stringify({ code, at: Date.now() }))
    return true
  } catch {
    return false
  }
}

/** The remembered affiliate code, if it is less than 60 days old. */
export function storedReferral(): string | null {
  try {
    const raw = localStorage.getItem(REF_KEY)
    if (!raw) return null
    const v = JSON.parse(raw) as { code?: string; at?: number }
    if (!v.code || !CODE.test(v.code) || !v.at || Date.now() - v.at > REF_DAYS * 86_400_000) {
      localStorage.removeItem(REF_KEY)
      return null
    }
    return v.code
  } catch {
    return null
  }
}

export type Programme = {
  commission_rate_bps: number
  first_payment_only: boolean // earn on the business's first payment only
  commission_months: number // when not first-payment-only
  hold_days: number
  min_payout: number
}
export const DEFAULT_PROGRAMME: Programme = { commission_rate_bps: 5000, first_payment_only: true, commission_months: 12, hold_days: 30, min_payout: 500000 }
/** One sentence on what an affiliate earns, e.g. "50% of the first payment each business makes". */
export const earnsLine = (p: Pick<Programme, 'commission_rate_bps' | 'first_payment_only' | 'commission_months'>) =>
  p.first_payment_only
    ? `${percent(p.commission_rate_bps)} of the first payment each business you refer makes, whether they pay for one month or a whole year`
    : `${percent(p.commission_rate_bps)} of every payment each business you refer makes in its first ${p.commission_months} months`
export const programme = () => call<Programme>('programme')
