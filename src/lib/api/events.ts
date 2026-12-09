import api from './client'

/** Who pays the ₦100 OgaOS charge and Paystack's fee, chosen per event. */
export type FeeMode = 'absorb' | 'pass_on'

export interface FeeRules {
  service_charge: number
  paystack_percent_bps: number
  paystack_flat: number
  paystack_flat_from: number
  paystack_cap: number
}

/** The same rules the server uses (kobo). Defaults match OgaOS's settings. */
export const DEFAULT_FEES: FeeRules = {
  service_charge: 10000,
  paystack_percent_bps: 150,
  paystack_flat: 10000,
  paystack_flat_from: 250000,
  paystack_cap: 200000,
}

export function paystackFee(amount: number, r: FeeRules = DEFAULT_FEES) {
  if (amount <= 0) return 0
  let fee = Math.ceil((amount * r.paystack_percent_bps) / 10000)
  if (amount >= r.paystack_flat_from) fee += r.paystack_flat
  return Math.min(fee, r.paystack_cap)
}

/** What the buyer pays and what the business receives for a subtotal. */
export function priceOrder(subtotal: number, mode: FeeMode, r: FeeRules = DEFAULT_FEES) {
  if (subtotal <= 0) return { subtotal: 0, buyerFees: 0, total: 0, serviceCharge: 0, processingFee: 0, businessGets: 0 }
  let total = subtotal
  if (mode === 'pass_on') {
    total = subtotal + r.service_charge
    for (let i = 0; i < 20; i++) {
      const next = subtotal + r.service_charge + paystackFee(total, r)
      if (next === total) break
      total = next
    }
    while (total - r.service_charge - paystackFee(total, r) < subtotal) total++
  }
  const processingFee = paystackFee(total, r)
  return {
    subtotal,
    buyerFees: total - subtotal,
    total,
    serviceCharge: r.service_charge,
    processingFee,
    businessGets: total - r.service_charge - processingFee,
  }
}

export interface EventTicketType {
  id: string
  name: string
  description: string | null
  price: number // kobo
  quantity: number
  sold: number
  held: number
  available: number
  sort_order: number
  is_active: boolean
}

export interface OgaEvent {
  id: string
  slug: string
  title: string
  description: string | null
  venue: string
  starts_at: string
  ends_at: string | null
  sales_end_at: string | null
  status: 'draft' | 'published' | 'cancelled'
  max_per_order: number
  fee_mode: FeeMode
  tickets_sold: number
  checked_in: number
  revenue: number // kobo, what the business receives after fees
  orders: number
  created_at: string
  ticket_types?: EventTicketType[]
}

export interface EventOrder {
  reference: string
  buyer_name: string
  buyer_email: string | null
  buyer_phone: string | null
  tickets: number
  checked_in: number
  summary: string
  subtotal: number
  total: number
  buyer_fees: number
  business_gets: number
  paid_at: string | null
  channel: string | null
}

export interface CheckInResult {
  result: 'admitted' | 'already_used' | 'cancelled' | 'not_found' | 'other_event'
  message: string
  code: string
  holder_name?: string
  type_name?: string
  seq?: number
  of?: number
  checked_in_at?: string
}

export interface TicketTypeInput {
  name?: string
  description?: string
  price?: number
  quantity?: number
  sort_order?: number
  is_active?: boolean
}

export interface EventInput {
  title?: string
  description?: string
  venue?: string
  starts_at?: string
  ends_at?: string
  sales_end_at?: string
  clear_ends_at?: boolean
  clear_sales_end_at?: boolean
  max_per_order?: number
  fee_mode?: FeeMode
  status?: OgaEvent['status']
  ticket_types?: TicketTypeInput[]
}

type Envelope<T> = { data: T; message?: string }

export const listEvents = async () => (await api.get<Envelope<OgaEvent[]>>('/events')).data.data ?? []
export const getEvent = async (id: string) => (await api.get<Envelope<OgaEvent>>(`/events/${id}`)).data.data
export const createEvent = async (body: EventInput) => (await api.post<Envelope<OgaEvent>>('/events', body)).data
export const updateEvent = async (id: string, body: EventInput) => (await api.patch<Envelope<OgaEvent>>(`/events/${id}`, body)).data
export const addTicketType = async (id: string, body: TicketTypeInput) =>
  (await api.post<Envelope<OgaEvent>>(`/events/${id}/ticket-types`, body)).data
export const updateTicketType = async (id: string, tid: string, body: TicketTypeInput) =>
  (await api.patch<Envelope<OgaEvent>>(`/events/${id}/ticket-types/${tid}`, body)).data
export const listEventOrders = async (id: string) => (await api.get<Envelope<EventOrder[]>>(`/events/${id}/orders`)).data.data ?? []
export const checkInTicket = async (id: string, code: string) =>
  (await api.post<Envelope<CheckInResult>>(`/events/${id}/check-in`, { code })).data.data

// ── Public ──
export interface PublicTicketType {
  id: string
  name: string
  description: string | null
  price: number
  available: number
}

export interface PublicEvent {
  id: string
  slug: string
  title: string
  description: string | null
  venue: string
  starts_at: string
  ends_at: string | null
  cover_image_url: string | null
  max_per_order: number
  business_name: string
  business_slug: string
  business_logo: string | null
  sales_open: boolean
  closed_reason?: string
  service_charge: number
  fee_mode: FeeMode
  fees: FeeRules
  ticket_types: PublicTicketType[] | null
}

export interface OrderResult {
  reference: string
  authorization_url?: string
  access_token?: string
  subtotal: number
  buyer_fees: number
  total: number
}

export interface IssuedTicket {
  code: string
  type_name: string
  holder_name: string
  seq: number
  status: 'valid' | 'used' | 'cancelled'
  checked_in_at: string | null
}

export interface BuyerTickets {
  reference: string
  status: 'pending' | 'paid' | 'expired' | 'cancelled'
  buyer_name: string
  subtotal: number
  buyer_fees: number
  total: number
  paid_at: string | null
  event: PublicEvent
  tickets: IssuedTicket[]
  count: number
}

export const getPublicEvent = async (slug: string) =>
  (await api.get<Envelope<PublicEvent>>(`/public/events/${encodeURIComponent(slug)}`)).data.data
export const createTicketOrder = async (
  slug: string,
  body: { buyer_name: string; buyer_email: string; buyer_phone: string; items: { ticket_type_id: string; quantity: number }[] },
) => (await api.post<Envelope<OrderResult>>(`/public/events/${encodeURIComponent(slug)}/orders`, body)).data.data
export const confirmTicketOrder = async (reference: string) =>
  (await api.post<Envelope<{ status: string; access_token?: string }>>(`/public/ticket-orders/${encodeURIComponent(reference)}/confirm`, {})).data
    .data
export const getBuyerTickets = async (token: string) =>
  (await api.get<Envelope<BuyerTickets>>(`/public/tickets/${encodeURIComponent(token)}`)).data.data

export const naira = (kobo: number) =>
  kobo === 0 ? 'Free' : `₦${(kobo / 100).toLocaleString('en-NG', { maximumFractionDigits: 2 })}`
export const eventDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-NG', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Africa/Lagos' })
export const eventTime = (iso: string) =>
  new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Africa/Lagos' })
/** <input type="datetime-local"> value (Lagos time) ↔ ISO instant. */
export const toLocalInput = (iso: string | null) => {
  if (!iso) return ''
  const d = new Date(new Date(iso).getTime() + 3600_000)
  return d.toISOString().slice(0, 16)
}
export const fromLocalInput = (v: string) => (v ? `${v}:00+01:00` : '')
