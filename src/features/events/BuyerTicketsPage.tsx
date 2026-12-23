'use client'
import { asApiError } from '@/lib/api/errors'
import { confirmTicketOrder, getBuyerTickets, naira } from '@/lib/api/events'
import { useQuery } from '@tanstack/react-query'
import { CheckCircle2, Download, ImageDown, Loader2, Share2, Ticket } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { Shell } from './EventPage'
import { TicketCard } from './TicketCard'
import { downloadTicketImage, downloadTicketsPdf } from './downloadTicket'

/** The buyer's tickets, ready to download, save and share. */
export function BuyerTicketsPage({ token }: { token: string }) {
  const q = useQuery({ queryKey: ['buyer-tickets', token], queryFn: () => getBuyerTickets(token), retry: false })
  const refs = useRef<(HTMLDivElement | null)[]>([])
  const [busy, setBusy] = useState('')
  const d = q.data

  if (q.isLoading)
    return (
      <Shell>
        <div className="h-[560px] animate-pulse rounded-3xl bg-white" />
      </Shell>
    )
  if (q.isError || !d)
    return (
      <Shell>
        <div className="rounded-3xl bg-white p-10 text-center">
          <Ticket className="mx-auto size-10 text-[#94A3B8]" />
          <h1 className="mt-4 text-xl font-bold">Tickets not found</h1>
          <p className="mt-2 text-sm text-[#475569]">{q.error ? asApiError(q.error).message : 'Use the link from your purchase.'}</p>
        </div>
      </Shell>
    )
  if (d.status !== 'paid')
    return (
      <Shell>
        <div className="rounded-3xl bg-white p-10 text-center">
          <h1 className="text-xl font-bold">No tickets on this order</h1>
          <p className="mt-2 text-sm text-[#475569]">This order was not paid, so no tickets were issued.</p>
          <a href={`/events/${d.event.slug}`} className="mt-6 inline-block rounded-xl bg-[#2563EB] px-5 py-3 font-semibold text-white">
            Back to the event
          </a>
        </div>
      </Shell>
    )

  const ev = d.event
  const run = async (key: string, fn: () => Promise<void>) => {
    setBusy(key)
    try {
      await fn()
    } catch {
      alert('The download did not work. Take a screenshot of your ticket instead.')
    } finally {
      setBusy('')
    }
  }
  const share = () => {
    const url = window.location.href
    const text = `My ticket${d.count > 1 ? 's' : ''} for ${ev.title} (${ev.business_name}): ${url}`
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener')
  }

  return (
    <Shell>
      <section className="rounded-3xl bg-white p-6 text-center">
        <CheckCircle2 className="mx-auto size-12 text-[#16A34A]" />
        <h1 className="mt-3 text-2xl font-bold">{d.count > 1 ? `Your ${d.count} tickets are ready` : 'Your ticket is ready'}</h1>
        <p className="mt-1 text-sm text-[#475569]">
          {ev.title} · {d.total === 0 ? 'Free' : `Paid ${naira(d.total)}`}
        </p>
        <div className="mt-5 grid gap-2 sm:grid-cols-2">
          <button
            onClick={() => run('pdf', () => downloadTicketsPdf(refs.current.filter(Boolean) as HTMLDivElement[], ev.title))}
            disabled={!!busy}
            className="flex h-12 items-center justify-center gap-2 rounded-xl bg-[#2563EB] font-semibold text-white disabled:opacity-50"
          >
            {busy === 'pdf' ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />}
            Download {d.count > 1 ? 'all (PDF)' : 'PDF'}
          </button>
          <button onClick={share} className="flex h-12 items-center justify-center gap-2 rounded-xl bg-[#25D366] font-semibold text-[#063B1D]">
            <Share2 className="size-4" /> Share on WhatsApp
          </button>
        </div>
        <p className="mt-4 text-xs text-[#64748B]">
          Save this page or download your ticket{d.count > 1 ? 's' : ''}. Anyone with this link can open {d.count > 1 ? 'them' : 'it'}, so share it only with people
          attending.
        </p>
      </section>

      {(d.extras ?? []).length > 0 && (
        <section className="rounded-3xl bg-white p-6" aria-label="Your food, drinks and extras">
          <h2 className="text-lg font-bold">Your food, drinks and extras</h2>
          <p className="mt-1 text-sm text-[#475569]">Show your ticket to collect them at the event.</p>
          <ul className="mt-3 divide-y divide-[#E2E8F0]">
            {d.extras!.map((x) => (
              <li key={`${x.category}-${x.name}`} className="flex justify-between gap-3 py-2.5 text-[15px]">
                <span>
                  <strong className="tabular-nums">{x.quantity} ×</strong> {x.name}
                  <span className="block text-xs text-[#64748B]">
                    {x.category}
                    {x.kind === 'choice' ? ' · included' : ''}
                  </span>
                </span>
                {x.kind === 'paid' && <span className="shrink-0 font-semibold tabular-nums">{naira(x.unit_price * x.quantity)}</span>}
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="flex flex-col items-center gap-6 py-2">
        {d.tickets.map((t, i) => (
          <div key={t.code} className="flex flex-col items-center gap-2">
            <TicketCard
              ref={(el) => {
                refs.current[i] = el
              }}
              businessName={ev.business_name}
              businessLogo={ev.business_logo}
              eventTitle={ev.title}
              startsAt={ev.starts_at}
              venue={ev.venue}
              holderName={t.holder_name}
              typeName={t.type_name}
              includes={t.includes}
              seq={t.seq}
              of={d.count}
              code={t.code}
              reference={d.reference}
              status={t.status}
            />
            <button
              onClick={() => run(t.code, () => downloadTicketImage(refs.current[i]!, ev.title, t.code))}
              disabled={!!busy}
              className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold text-[#2563EB] hover:bg-white disabled:opacity-50"
            >
              {busy === t.code ? <Loader2 className="size-4 animate-spin" /> : <ImageDown className="size-4" />}
              Save as image
            </button>
          </div>
        ))}
      </div>
    </Shell>
  )
}

/** Where Paystack sends the buyer back: confirm the payment, then show the tickets. */
export function PaymentReturnPage({ slug, reference }: { slug: string; reference: string }) {
  const router = useRouter()
  const [state, setState] = useState<'checking' | 'failed' | 'slow' | 'error'>('checking')
  const [message, setMessage] = useState('')

  useEffect(() => {
    if (!reference) {
      setState('error')
      setMessage('The payment link is missing its reference.')
      return
    }
    let stop = false
    let tries = 0
    const tick = async () => {
      tries++
      try {
        const r = await confirmTicketOrder(reference)
        if (stop) return
        if (r.status === 'paid' && r.access_token) return router.replace(`/tickets/${r.access_token}`)
        if (r.status === 'failed' || r.status === 'expired' || r.status === 'cancelled') return setState('failed')
      } catch (e) {
        if (stop) return
        const err = asApiError(e)
        if (err.status === 404) {
          setMessage(err.message)
          return setState('error')
        }
      }
      if (tries === 12) setState('slow')
      if (tries < 40) setTimeout(tick, tries < 10 ? 2000 : 5000)
    }
    void tick()
    return () => {
      stop = true
    }
  }, [reference, router])

  return (
    <Shell>
      <div className="rounded-3xl bg-white p-10 text-center">
        {state === 'checking' || state === 'slow' ? (
          <>
            <Loader2 className="mx-auto size-10 animate-spin text-[#2563EB]" />
            <h1 className="mt-4 text-xl font-bold">Confirming your payment…</h1>
            <p className="mt-2 text-sm text-[#475569]">
              {state === 'slow'
                ? 'This is taking longer than usual. Keep this page open; your tickets will appear as soon as Paystack confirms the payment.'
                : 'Your tickets will appear in a moment.'}
            </p>
          </>
        ) : state === 'failed' ? (
          <>
            <h1 className="text-xl font-bold">Payment not completed</h1>
            <p className="mt-2 text-sm text-[#475569]">You were not charged for tickets. You can try again.</p>
            <a href={`/events/${slug}`} className="mt-6 inline-block rounded-xl bg-[#2563EB] px-5 py-3 font-semibold text-white">
              Try again
            </a>
          </>
        ) : (
          <>
            <h1 className="text-xl font-bold">We could not find this payment</h1>
            <p className="mt-2 text-sm text-[#475569]">{message}</p>
          </>
        )}
      </div>
    </Shell>
  )
}
