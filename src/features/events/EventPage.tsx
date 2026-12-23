'use client'
import { asApiError } from '@/lib/api/errors'
import {
  createTicketOrder,
  DEFAULT_FEES,
  eventDate,
  eventTime,
  getPublicEvent,
  groupItems,
  itemFor,
  naira,
  priceOrder,
  type PublicEvent,
  type PublicItem,
} from '@/lib/api/events'
import { useMutation, useQuery } from '@tanstack/react-query'
import { CalendarDays, Check, Clock, Loader2, MapPin, Minus, Plus, ShieldCheck, Ticket, UtensilsCrossed } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useState } from 'react'

const field = 'h-12 w-full rounded-xl border border-[#CBD5E1] bg-white px-4 text-base text-[#0F172A] outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20'

/** Public event page: pick tickets, enter your details, pay. */
export default function EventPage({ slug }: { slug: string }) {
  const router = useRouter()
  const q = useQuery({ queryKey: ['public-event', slug], queryFn: () => getPublicEvent(slug), retry: false })
  const [qty, setQty] = useState<Record<string, number>>({})
  const [picks, setPicks] = useState<Record<string, number>>({})
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [error, setError] = useState('')
  const ev = q.data
  const types = ev?.ticket_types ?? []

  const items = useMemo(() => ev?.items ?? [], [ev?.items])
  const groups = useMemo(() => groupItems(items), [items])
  const count = Object.values(qty).reduce((a, b) => a + b, 0)
  const ticketsTotal = types.reduce((t, ty) => t + ty.price * (qty[ty.id] ?? 0), 0)
  const extrasTotal = items.reduce((t, it) => t + (it.kind === 'paid' ? it.price * (picks[it.id] ?? 0) : 0), 0)
  const subtotal = ticketsTotal + extrasTotal
  // Guests in the order whose ticket includes a group.
  const guestsFor = (it: PublicItem) => Object.entries(qty).reduce((n, [tid, q]) => n + (itemFor(it, tid) ? q : 0), 0)
  const choiceGroups = groups.filter((g) => g.items[0]!.kind === 'choice')
  const missing = choiceGroups.find((g) => {
    const need = guestsFor(g.items[0]!)
    return g.items.reduce((n, it) => n + (picks[it.id] ?? 0), 0) !== need
  })

  // When tickets are removed, trim choices that no longer have a guest.
  useEffect(() => {
    setPicks((cur) => {
      let changed = false
      const next = { ...cur }
      for (const g of choiceGroups) {
        let over = g.items.reduce((n, it) => n + (next[it.id] ?? 0), 0) - guestsFor(g.items[0]!)
        for (let i = g.items.length - 1; over > 0 && i >= 0; i--) {
          const id = g.items[i]!.id
          const take = Math.min(over, next[id] ?? 0)
          if (take) {
            next[id] = (next[id] ?? 0) - take
            over -= take
            changed = true
          }
        }
      }
      return changed ? next : cur
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qty])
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
        extras: Object.entries(picks)
          .filter(([, n]) => n > 0)
          .map(([item_id, quantity]) => ({ item_id, quantity })),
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
  const ready = count > 0 && nameOk && emailOk && ev.sales_open && !missing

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
                    <TicketIncludes items={items} typeId={t.id} />
                    <p className="mt-1 font-bold text-[#0F172A]">
                      {naira(t.price)}
                      {ev.fee_mode === 'pass_on' && t.price > 0 && <span className="ml-1 text-xs font-medium text-[#64748B]">+ fees</span>}
                    </p>
                    {soldOut ? (
                      <p className="text-xs font-semibold text-[#B91C1C]">Sold out</p>
                    ) : (
                      t.available <= 20 && <p className="text-xs font-semibold text-[#1D4ED8]">Only {t.available} left</p>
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

          {groups.length > 0 && (
            <MenuSection ev={ev} groups={groups} qty={qty} picks={picks} setPicks={setPicks} guestsFor={guestsFor} />
          )}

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
                  <dd className="tabular-nums">{ticketsTotal === 0 ? 'Free' : naira(ticketsTotal)}</dd>
                </div>
                {extrasTotal > 0 && (
                  <div className="flex justify-between">
                    <dt>Food, drinks and extras</dt>
                    <dd className="tabular-nums">{naira(extrasTotal)}</dd>
                  </div>
                )}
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
            {count > 0 && missing && (
              <p className="text-center text-xs text-[#64748B]">Choose {missing.category.toLowerCase()} for each guest to continue.</p>
            )}
            {count > 0 && !missing && !nameOk && <p className="text-center text-xs text-[#64748B]">Enter your first and last name to continue.</p>}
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

function TicketIncludes({ items, typeId }: { items: PublicItem[]; typeId: string }) {
  const cats: string[] = []
  for (const it of items) if (it.kind !== 'paid' && itemFor(it, typeId) && !cats.includes(it.category)) cats.push(it.category)
  if (cats.length === 0) return null
  return (
    <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-[#1D4ED8]">
      <UtensilsCrossed className="size-3.5" /> Includes {cats.join(', ')}
    </p>
  )
}

const HEADINGS: Record<string, string> = {
  included: 'Included with your ticket',
  separate: 'Add food and drinks to your order',
  mixed: 'What is included, and what you can add',
}

function Stepper({ n, max, label, onChange }: { n: number; max: number; label: string; onChange: (n: number) => void }) {
  return (
    <div className="flex shrink-0 items-center gap-2">
      <button type="button" onClick={() => onChange(Math.max(0, n - 1))} disabled={n === 0} aria-label={`One fewer ${label}`} className="flex size-10 items-center justify-center rounded-full border border-[#CBD5E1] disabled:opacity-30">
        <Minus className="size-4" />
      </button>
      <span className="w-6 text-center text-lg font-bold tabular-nums" aria-live="polite">
        {n}
      </span>
      <button type="button" onClick={() => onChange(Math.min(max, n + 1))} disabled={n >= max} aria-label={`One more ${label}`} className="flex size-10 items-center justify-center rounded-full bg-[#2563EB] text-white disabled:opacity-30">
        <Plus className="size-4" />
      </button>
    </div>
  )
}

function MenuSection({
  ev,
  groups,
  qty,
  picks,
  setPicks,
  guestsFor,
}: {
  ev: PublicEvent
  groups: { category: string; items: PublicItem[] }[]
  qty: Record<string, number>
  picks: Record<string, number>
  setPicks: React.Dispatch<React.SetStateAction<Record<string, number>>>
  guestsFor: (it: PublicItem) => number
}) {
  const typeName = (id: string) => ev.ticket_types?.find((t) => t.id === id)?.name ?? 'some'
  const forText = (it: PublicItem) => (it.ticket_type_ids.length ? ` with ${it.ticket_type_ids.map(typeName).join(' and ')} tickets` : '')
  const anyTickets = Object.values(qty).some((n) => n > 0)
  return (
    <section className="space-y-5 rounded-3xl bg-white p-6" aria-label="Food, drinks and more">
      <div>
        <h2 className="flex items-center gap-2 text-lg font-bold text-[#0F172A]">
          <UtensilsCrossed className="size-5 text-[#2563EB]" /> Food, drinks and more
        </h2>
        <p className="text-sm text-[#475569]">{HEADINGS[ev.menu_mode] ?? ''}</p>
      </div>
      {groups.map((g) => {
        const first = g.items[0]!
        if (first.kind === 'included')
          return (
            <div key={g.category} className="space-y-1.5">
              <p className="flex items-baseline justify-between gap-2 font-semibold text-[#0F172A]">
                {g.category}
                <span className="text-xs font-medium text-[#16A34A]">Included{forText(first)}</span>
              </p>
              <ul className="space-y-1 text-[15px] text-[#334155]">
                {g.items.map((it) => (
                  <li key={it.id}>
                    {it.name}
                    {it.details && <span className="text-[#64748B]"> · {it.details}</span>}
                  </li>
                ))}
              </ul>
            </div>
          )
        if (first.kind === 'choice') {
          const guests = guestsFor(first)
          const chosen = g.items.reduce((n, it) => n + (picks[it.id] ?? 0), 0)
          const single = guests === 1
          return (
            <div key={g.category} className="space-y-2" role="group" aria-label={`Choose ${g.category}`}>
              <p className="flex items-baseline justify-between gap-2 font-semibold text-[#0F172A]">
                {guests > 1 ? `Choose ${g.category.toLowerCase()} for each guest` : `Choose your ${g.category.toLowerCase()}`}
                {guests > 0 ? (
                  <span className={`text-xs font-semibold ${chosen === guests ? 'text-[#16A34A]' : 'text-[#1D4ED8]'}`}>
                    {chosen} of {guests} chosen
                  </span>
                ) : (
                  <span className="text-xs font-medium text-[#64748B]">Included{forText(first)}</span>
                )}
              </p>
              {guests === 0 && (
                <p className="text-sm text-[#64748B]">
                  {anyTickets ? `Not included with the tickets you chose.` : 'Choose your tickets first.'} Options:{' '}
                  {g.items.map((it) => it.name).join(', ')}.
                </p>
              )}
              {guests > 0 &&
                g.items.map((it) => {
                  const n = picks[it.id] ?? 0
                  if (single)
                    return (
                      <button
                        key={it.id}
                        type="button"
                        role="radio"
                        aria-checked={n === 1}
                        onClick={() => setPicks((cur) => ({ ...cur, ...Object.fromEntries(g.items.map((x) => [x.id, x.id === it.id ? 1 : 0])) }))}
                        className={`flex w-full items-center justify-between gap-3 rounded-2xl border p-3.5 text-left ${n === 1 ? 'border-[#2563EB] bg-[#EFF6FF]' : 'border-[#E2E8F0]'}`}
                      >
                        <span>
                          <span className="block font-medium">{it.name}</span>
                          {it.details && <span className="block text-sm text-[#64748B]">{it.details}</span>}
                        </span>
                        <span className={`flex size-6 shrink-0 items-center justify-center rounded-full border-2 ${n === 1 ? 'border-[#2563EB] bg-[#2563EB] text-white' : 'border-[#CBD5E1]'}`}>
                          {n === 1 && <Check className="size-4" />}
                        </span>
                      </button>
                    )
                  return (
                    <div key={it.id} className={`flex items-center justify-between gap-3 rounded-2xl border p-3.5 ${n > 0 ? 'border-[#2563EB] bg-[#EFF6FF]' : 'border-[#E2E8F0]'}`}>
                      <div className="min-w-0">
                        <p className="font-medium">{it.name}</p>
                        {it.details && <p className="text-sm text-[#64748B]">{it.details}</p>}
                      </div>
                      <Stepper n={n} max={n + (guests - chosen)} label={it.name} onChange={(v) => setPicks((cur) => ({ ...cur, [it.id]: v }))} />
                    </div>
                  )
                })}
            </div>
          )
        }
        return (
          <div key={g.category} className="space-y-2">
            <p className="flex items-baseline justify-between gap-2 font-semibold text-[#0F172A]">
              {g.category}
              <span className="text-xs font-medium text-[#64748B]">Extra cost</span>
            </p>
            {g.items.map((it) => {
              const n = picks[it.id] ?? 0
              const left = it.available ?? Infinity
              const soldOut = left <= 0
              return (
                <div key={it.id} className={`flex items-center justify-between gap-3 rounded-2xl border p-3.5 ${n > 0 ? 'border-[#2563EB] bg-[#EFF6FF]' : 'border-[#E2E8F0]'}`}>
                  <div className="min-w-0">
                    <p className="font-medium">{it.name}</p>
                    {it.details && <p className="text-sm text-[#64748B]">{it.details}</p>}
                    <p className="mt-0.5 font-bold">
                      {naira(it.price)}
                      {ev.fee_mode === 'pass_on' && <span className="ml-1 text-xs font-medium text-[#64748B]">+ fees</span>}
                    </p>
                    {soldOut ? (
                      <p className="text-xs font-semibold text-[#B91C1C]">Sold out</p>
                    ) : (
                      left <= 10 && <p className="text-xs font-semibold text-[#1D4ED8]">Only {left} left</p>
                    )}
                  </div>
                  {!soldOut && (
                    <Stepper n={n} max={Math.min(it.max_per_order, left)} label={it.name} onChange={(v) => setPicks((cur) => ({ ...cur, [it.id]: v }))} />
                  )}
                </div>
              )
            })}
          </div>
        )
      })}
    </section>
  )
}
