'use client'
import { asApiError } from '@/lib/api/errors'
import { createTicketOrder, DEFAULT_FEES, eventDate, eventTime, getPublicEvent, naira, priceOrder } from '@/lib/api/events'
import { useMutation, useQuery } from '@tanstack/react-query'
import { CalendarDays, Clock, Loader2, MapPin, Minus, Plus, ShieldCheck, Ticket } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useMemo, useState } from 'react'

const field = 'h-12 w-full rounded-xl border border-[#CBD5E1] bg-white px-4 text-base text-[#0F172A] outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20'

/** Public event page: pick tickets, enter your details, pay. */
export default function EventPage({ slug }: { slug: string }) {
  const router = useRouter()
  const q = useQuery({ queryKey: ['public-event', slug], queryFn: () => getPublicEvent(slug), retry: false })
  const [qty, setQty] = useState<Record<string, number>>({})
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [error, setError] = useState('')
  const ev = q.data
  const types = ev?.ticket_types ?? []

  const count = Object.values(qty).reduce((a, b) => a + b, 0)
  const subtotal = types.reduce((t, ty) => t + ty.price * (qty[ty.id] ?? 0), 0)
  const quote = priceOrder(subtotal, ev?.fee_mode ?? 'absorb', ev?.fees ?? DEFAULT_FEES)
  const fees = quote.buyerFees
  const total = quote.total
  const max = ev?.max_per_order ?? 10
  const fromPrice = useMemo(() => {
    const paid = types.filter((t) => t.price > 0).map((t) => t.price)
    return types.length === 0 ? null : paid.length < types.length ? 0 : Math.min(...paid)
  }, [types])

  const buy = useMutation({
    mutationFn: () =>
      createTicketOrder(slug, {
        buyer_name: name,
        buyer_email: email,
        buyer_phone: phone,
        items: Object.entries(qty)
          .filter(([, n]) => n > 0)
          .map(([ticket_type_id, quantity]) => ({ ticket_type_id, quantity })),
      }),
    onSuccess: (res) => {
      if (res.authorization_url) window.location.assign(res.authorization_url)
      else if (res.access_token) router.push(`/tickets/${res.access_token}`)
    },
    onError: (e) => setError(asApiError(e).message),
  })

  if (q.isLoading)
    return (
      <Shell>
        <div className="h-96 animate-pulse rounded-3xl bg-white" />
      </Shell>
    )
  if (q.isError || !ev)
    return (
      <Shell>
        <div className="rounded-3xl bg-white p-10 text-center">
          <Ticket className="mx-auto size-10 text-[#94A3B8]" />
          <h1 className="mt-4 text-xl font-bold">Event not found</h1>
          <p className="mt-2 text-sm text-[#475569]">{q.error ? asApiError(q.error).message : 'Check the link you were sent.'}</p>
        </div>
      </Shell>
    )

  const step = (id: string, d: number, available: number) =>
    setQty((cur) => {
      const n = Math.max(0, Math.min(available, (cur[id] ?? 0) + d))
      if (d > 0 && count >= max) return cur
      return { ...cur, [id]: n }
    })
  const nameOk = name.trim().split(/\s+/).length >= 2
  const emailOk = total === 0 ? true : /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
  const ready = count > 0 && nameOk && emailOk && ev.sales_open

  return (
    <Shell>
      <article className="overflow-hidden rounded-3xl bg-white shadow-[0_14px_40px_rgba(15,23,42,0.08)]">
        <header className="flex items-center gap-3 bg-[#2563EB] px-6 py-5">
          <div className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white">
            {ev.business_logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={ev.business_logo} alt="" className="size-full object-contain" />
            ) : (
              <span className="font-bold text-[#2563EB]">{ev.business_name.slice(0, 1)}</span>
            )}
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#DBEAFE]">Presented by</p>
            <p className="font-bold text-white">{ev.business_name}</p>
          </div>
        </header>
        <div className="space-y-5 p-6">
          <h1 className="text-3xl font-bold leading-tight tracking-tight text-[#0F172A] sm:text-4xl">{ev.title}</h1>
          <ul className="space-y-2.5 text-[15px] text-[#334155]">
            <li className="flex items-center gap-3">
              <CalendarDays className="size-5 text-[#2563EB]" /> {eventDate(ev.starts_at)}
            </li>
            <li className="flex items-center gap-3">
              <Clock className="size-5 text-[#2563EB]" /> {eventTime(ev.starts_at)}
              {ev.ends_at && ` – ${eventTime(ev.ends_at)}`}
            </li>
            <li className="flex items-start gap-3">
              <MapPin className="mt-0.5 size-5 shrink-0 text-[#2563EB]" /> {ev.venue}
            </li>
          </ul>
          {ev.description && <p className="whitespace-pre-line text-[15px] leading-relaxed text-[#475569]">{ev.description}</p>}
          {fromPrice !== null && ev.sales_open && (
            <p className="text-sm font-semibold text-[#0F172A]">Tickets from {naira(fromPrice)}</p>
          )}
        </div>
      </article>

      {!ev.sales_open ? (
        <section className="rounded-3xl bg-white p-6 text-center">
          <p className="font-semibold text-[#0F172A]">{ev.closed_reason || 'Tickets are not on sale.'}</p>
        </section>
      ) : (
        <>
          <section className="space-y-3 rounded-3xl bg-white p-6" aria-label="Choose tickets">
            <h2 className="text-lg font-bold text-[#0F172A]">Choose tickets</h2>
            {types.map((t) => {
              const n = qty[t.id] ?? 0
              const soldOut = t.available <= 0
              return (
                <div key={t.id} className={`flex items-center justify-between gap-4 rounded-2xl border p-4 ${n > 0 ? 'border-[#2563EB] bg-[#EFF6FF]' : 'border-[#E2E8F0]'}`}>
                  <div className="min-w-0">
                    <p className="font-semibold text-[#0F172A]">{t.name}</p>
                    {t.description && <p className="text-sm text-[#475569]">{t.description}</p>}
                    <p className="mt-1 font-bold text-[#0F172A]">
                      {naira(t.price)}
                      {ev.fee_mode === 'pass_on' && t.price > 0 && <span className="ml-1 text-xs font-medium text-[#64748B]">+ fees</span>}
                    </p>
                    {soldOut ? (
                      <p className="text-xs font-semibold text-[#B91C1C]">Sold out</p>
                    ) : (
                      t.available <= 20 && <p className="text-xs font-semibold text-[#C2410C]">Only {t.available} left</p>
                    )}
                  </div>
                  {!soldOut && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => step(t.id, -1, t.available)}
                        disabled={n === 0}
                        aria-label={`One fewer ${t.name}`}
                        className="flex size-11 items-center justify-center rounded-full border border-[#CBD5E1] text-[#0F172A] disabled:opacity-30"
                      >
                        <Minus className="size-4" />
                      </button>
                      <span className="w-6 text-center text-lg font-bold tabular-nums text-[#0F172A]" aria-live="polite">
                        {n}
                      </span>
                      <button
                        type="button"
                        onClick={() => step(t.id, 1, t.available)}
                        disabled={n >= t.available || count >= max}
                        aria-label={`One more ${t.name}`}
                        className="flex size-11 items-center justify-center rounded-full bg-[#2563EB] text-white disabled:opacity-30"
                      >
                        <Plus className="size-4" />
                      </button>
                    </div>
                  )}
                </div>
              )
            })}
            {count >= max && <p className="text-xs text-[#475569]">You can buy up to {max} tickets in one order.</p>}
          </section>

          <section className="space-y-4 rounded-3xl bg-white p-6" aria-label="Your details">
            <h2 className="text-lg font-bold text-[#0F172A]">Your details</h2>
            <label className="block space-y-1.5 text-sm font-medium text-[#334155]">
              Full name (printed on your ticket)
              <input className={field} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" placeholder="e.g. Adaeze Okonkwo" />
            </label>
            <label className="block space-y-1.5 text-sm font-medium text-[#334155]">
              Email {total === 0 && <span className="text-[#64748B]">(optional)</span>}
              <input className={field} type="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" placeholder="for your payment receipt" />
            </label>
            <label className="block space-y-1.5 text-sm font-medium text-[#334155]">
              Phone number <span className="text-[#64748B]">(optional)</span>
              <input className={field} type="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" placeholder="0803 000 0000" />
            </label>
          </section>

          <section className="sticky bottom-3 space-y-3 rounded-3xl bg-white p-6 shadow-[0_-6px_30px_rgba(15,23,42,0.08)]">
            {count > 0 && (
              <dl className="space-y-1.5 text-sm text-[#475569]">
                <div className="flex justify-between">
                  <dt>
                    {count} {count === 1 ? 'ticket' : 'tickets'}
                  </dt>
                  <dd className="tabular-nums">{naira(subtotal)}</dd>
                </div>
                {fees > 0 && (
                  <div className="flex justify-between">
                    <dt>Fees</dt>
                    <dd className="tabular-nums">{naira(fees)}</dd>
                  </div>
                )}
                <div className="flex justify-between border-t border-[#E2E8F0] pt-2 text-base font-bold text-[#0F172A]">
                  <dt>Total</dt>
                  <dd className="tabular-nums">{total === 0 ? '₦0' : naira(total)}</dd>
                </div>
              </dl>
            )}
            {error && (
              <p role="alert" className="rounded-xl bg-[#FEF2F2] px-4 py-3 text-sm text-[#B91C1C]">
                {error}
              </p>
            )}
            <button
              onClick={() => {
                setError('')
                buy.mutate()
              }}
              disabled={!ready || buy.isPending}
              className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-[#2563EB] text-base font-bold text-white transition hover:bg-[#1D4ED8] disabled:opacity-40"
            >
              {buy.isPending && <Loader2 className="size-5 animate-spin" />}
              {count === 0 ? 'Choose your tickets' : total === 0 ? 'Get free tickets' : `Pay ${naira(total)}`}
            </button>
            {count > 0 && !nameOk && <p className="text-center text-xs text-[#64748B]">Enter your first and last name to continue.</p>}
            {total > 0 && (
              <p className="flex items-center justify-center gap-1.5 text-xs text-[#64748B]">
                <ShieldCheck className="size-4" /> Secure payment by Paystack. Your ticket is ready as soon as you pay.
              </p>
            )}
          </section>
        </>
      )}
    </Shell>
  )
}

export function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className="min-h-screen bg-[#E8EDF5] px-4 py-6 text-[#0F172A] sm:py-10" style={{ fontFamily: 'Inter, "Segoe UI", Arial, sans-serif' }}>
      <div className="mx-auto max-w-xl space-y-4">{children}</div>
      <p className="mt-8 text-center text-xs text-[#64748B]">
        Tickets powered by <strong className="text-[#0F172A]">OgaOS</strong>
      </p>
    </main>
  )
}
