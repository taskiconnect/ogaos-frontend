'use client'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { asApiError } from '@/lib/api/errors'
import {
  addTicketType,
  createEvent,
  eventDate,
  eventTime,
  fromLocalInput,
  getEvent,
  listEventOrders,
  listEvents,
  naira,
  toLocalInput,
  updateEvent,
  updateTicketType,
  priceOrder,
  saveEventItems,
  type EventTicketType,
  type FeeMode,
  type OgaEvent,
} from '@/lib/api/events'
import { getBusiness } from '@/lib/api/business'
import { useAuthStore } from '@/stores/authStore'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CalendarDays, Copy, ExternalLink, MapPin, Pencil, Plus, ScanLine, Share2, Ticket, Trash2, UtensilsCrossed, X } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'
import { toast } from 'sonner'
import { TicketCard } from './TicketCard'
import { draftFromItems, itemsFromDraft, MenuEditor, MenuSummary, type MenuDraft } from './MenuEditor'

const input = 'h-11 w-full rounded-xl border border-border bg-background px-3 text-sm outline-none focus:border-blue-500'
const STATUS: Record<OgaEvent['status'], { label: string; cls: string }> = {
  draft: { label: 'Draft', cls: 'bg-muted text-muted-foreground' },
  published: { label: 'On sale', cls: 'bg-emerald-500/15 text-emerald-400' },
  cancelled: { label: 'Cancelled', cls: 'bg-red-500/15 text-red-400' },
}
const publicLink = (slug: string) => `${typeof window !== 'undefined' ? window.location.origin : ''}/events/${slug}`

export function EventsListPage() {
  const owner = useAuthStore((s) => s.user?.role) === 'owner'
  const [creating, setCreating] = useState(false)
  const q = useQuery({ queryKey: ['events'], queryFn: listEvents })
  return (
    <main className="mx-auto max-w-5xl space-y-6 p-5 pb-24 sm:p-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Events</h1>
          <p className="mt-1 text-sm text-muted-foreground">Sell tickets with a link. Buyers pay online and get their ticket straight away.</p>
        </div>
        {owner && (
          <button onClick={() => setCreating(true)} className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-500">
            <Plus className="size-4" /> New event
          </button>
        )}
      </header>
      {q.isLoading && <div className="h-40 animate-pulse rounded-2xl bg-card" />}
      {q.isError && (
        <p role="alert" className="rounded-2xl border border-border p-5 text-sm">
          {asApiError(q.error).message}
        </p>
      )}
      {q.data && q.data.length === 0 && (
        <div className="rounded-2xl border border-dashed border-border p-10 text-center">
          <Ticket className="mx-auto size-10 text-muted-foreground" />
          <p className="mt-3 font-semibold">No events yet</p>
          <p className="mt-1 text-sm text-muted-foreground">Create an event, add ticket types and share the link.</p>
        </div>
      )}
      <ul className="grid gap-3 sm:grid-cols-2">
        {(q.data ?? []).map((e) => (
          <li key={e.id}>
            <Link href={`/dashboard/events/${e.id}`} className="block rounded-2xl border border-border bg-card p-5 transition hover:border-blue-500/60 oga-card">
              <div className="flex items-start justify-between gap-3">
                <p className="font-semibold leading-snug">{e.title}</p>
                <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs ${STATUS[e.status].cls}`}>{STATUS[e.status].label}</span>
              </div>
              <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
                <CalendarDays className="size-3.5" /> {eventDate(e.starts_at)} · {eventTime(e.starts_at)}
              </p>
              <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                <MapPin className="size-3.5" /> {e.venue}
              </p>
              <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                <Stat label="Sold" value={String(e.tickets_sold)} />
                <Stat label="Checked in" value={String(e.checked_in)} />
                <Stat label="You receive" value={naira(e.revenue).replace('Free', '₦0')} />
              </div>
            </Link>
          </li>
        ))}
      </ul>
      {creating && <CreateEventDialog onClose={() => setCreating(false)} />}
    </main>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-muted/50 p-2.5">
      <p className="text-[11px] text-muted-foreground">{label}</p>
      <p className="mt-0.5 text-sm font-semibold tabular-nums">{value}</p>
    </div>
  )
}

type TypeRow = { name: string; price: string; quantity: string; description: string }

function CreateEventDialog({ onClose }: { onClose: () => void }) {
  const qc = useQueryClient()
  const [title, setTitle] = useState('')
  const [venue, setVenue] = useState('')
  const [starts, setStarts] = useState('')
  const [ends, setEnds] = useState('')
  const [description, setDescription] = useState('')
  const [maxPerOrder, setMaxPerOrder] = useState('10')
  const [feeMode, setFeeMode] = useState<FeeMode>('absorb')
  const [types, setTypes] = useState<TypeRow[]>([{ name: 'Regular', price: '', quantity: '100', description: '' }])
  const [menu, setMenu] = useState<MenuDraft>({ mode: 'none', groups: [] })
  const setType = (i: number, patch: Partial<TypeRow>) => setTypes((t) => t.map((r, j) => (j === i ? { ...r, ...patch } : r)))
  const save = useMutation({
    mutationFn: () =>
      createEvent({
        menu_mode: menu.mode,
        items: itemsFromDraft(menu),
        title,
        venue,
        description,
        starts_at: fromLocalInput(starts),
        ends_at: ends ? fromLocalInput(ends) : undefined,
        max_per_order: Number(maxPerOrder) || 10,
        fee_mode: feeMode,
        ticket_types: types.map((t) => ({
          name: t.name.trim(),
          description: t.description.trim(),
          price: Math.round((Number(t.price) || 0) * 100),
          quantity: Number(t.quantity) || 0,
        })),
      }),
    onSuccess: (res) => {
      toast.success(res.message ?? 'Event saved.')
      void qc.invalidateQueries({ queryKey: ['events'] })
      onClose()
      if (res.data?.id) window.location.assign(`/dashboard/events/${res.data.id}`)
    },
    onError: (e) => toast.error(e instanceof Error && !('response' in e) ? e.message : asApiError(e).message),
  })
  const ok = title.trim() && venue.trim() && starts && types.every((t) => t.name.trim() && Number(t.quantity) > 0)
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-lg">
        <DialogTitle>New event</DialogTitle>
        <DialogDescription>It is saved as a draft. You can check everything, then publish it to start selling.</DialogDescription>
        <label className="block space-y-1.5 text-sm">
          <span className="font-medium">Event name</span>
          <input className={input} value={title} maxLength={160} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Owambe Night 2026" />
        </label>
        <label className="block space-y-1.5 text-sm">
          <span className="font-medium">Venue</span>
          <input className={input} value={venue} maxLength={255} onChange={(e) => setVenue(e.target.value)} placeholder="Hall name, area, city" />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="space-y-1.5 text-sm">
            <span className="font-medium">Starts</span>
            <input className={input} type="datetime-local" value={starts} onChange={(e) => setStarts(e.target.value)} />
          </label>
          <label className="space-y-1.5 text-sm">
            <span className="font-medium">Ends (optional)</span>
            <input className={input} type="datetime-local" value={ends} min={starts} onChange={(e) => setEnds(e.target.value)} />
          </label>
        </div>
        <label className="block space-y-1.5 text-sm">
          <span className="font-medium">About the event (optional)</span>
          <textarea className={`${input} h-24 py-2`} value={description} maxLength={5000} onChange={(e) => setDescription(e.target.value)} />
        </label>
        <fieldset className="space-y-3 rounded-xl border border-border p-3">
          <legend className="px-1 text-sm font-medium">Ticket types</legend>
          {types.map((t, i) => (
            <div key={i} className="space-y-2 rounded-lg bg-muted/40 p-3">
              <div className="flex gap-2">
                <input className={input} placeholder="Name, e.g. VIP" value={t.name} onChange={(e) => setType(i, { name: e.target.value })} aria-label="Ticket name" />
                {types.length > 1 && (
                  <button onClick={() => setTypes((x) => x.filter((_, j) => j !== i))} aria-label="Remove this ticket type" className="shrink-0 rounded-lg px-3 text-red-400 hover:bg-red-500/10">
                    <Trash2 className="size-4" />
                  </button>
                )}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <label className="text-xs text-muted-foreground">
                  Price (₦, 0 = free, else ₦500+)
                  <input className={input} type="number" inputMode="decimal" min={0} value={t.price} onChange={(e) => setType(i, { price: e.target.value })} />
                </label>
                <label className="text-xs text-muted-foreground">
                  Number available
                  <input className={input} type="number" inputMode="numeric" min={1} value={t.quantity} onChange={(e) => setType(i, { quantity: e.target.value })} />
                </label>
              </div>
            </div>
          ))}
          <button onClick={() => setTypes((x) => [...x, { name: '', price: '', quantity: '50', description: '' }])} className="flex items-center gap-1.5 text-sm text-blue-400">
            <Plus className="size-4" /> Add another ticket type
          </button>
        </fieldset>
        <label className="flex items-center justify-between gap-3 text-sm">
          <span>Most tickets one person can buy at once</span>
          <input className={`${input} w-24`} type="number" min={1} max={50} value={maxPerOrder} onChange={(e) => setMaxPerOrder(e.target.value)} />
        </label>
        <MenuEditor value={menu} onChange={setMenu} ticketTypes={types.map((t, i) => ({ key: `type:${i}`, name: t.name.trim() }))} />
        <FeeChoice value={feeMode} onChange={setFeeMode} examplePrice={Math.round((Number(types.find((t) => Number(t.price) > 0)?.price) || 0) * 100)} />
        <button onClick={() => save.mutate()} disabled={!ok || save.isPending} className="h-11 rounded-xl bg-blue-600 font-semibold text-white disabled:opacity-40">
          {save.isPending ? 'Saving…' : 'Save event'}
        </button>
      </DialogContent>
    </Dialog>
  )
}

export function EventManagePage({ id }: { id: string }) {
  const qc = useQueryClient()
  const owner = useAuthStore((s) => s.user?.role) === 'owner'
  const businessName = useAuthStore((s) => s.user?.business?.name) ?? 'Your business'
  const q = useQuery({ queryKey: ['events', id], queryFn: () => getEvent(id) })
  const business = useQuery({ queryKey: ['business'], queryFn: getBusiness, staleTime: 300_000 })
  const orders = useQuery({ queryKey: ['events', id, 'orders'], queryFn: () => listEventOrders(id) })
  const [editing, setEditing] = useState(false)
  const [typeEdit, setTypeEdit] = useState<EventTicketType | 'new' | null>(null)
  const [menuEdit, setMenuEdit] = useState(false)
  const status = useMutation({
    mutationFn: (s: OgaEvent['status']) => updateEvent(id, { status: s }),
    onSuccess: (res) => {
      toast.success(res.message ?? 'Saved.')
      void qc.invalidateQueries({ queryKey: ['events'] })
    },
    onError: (e) => toast.error(asApiError(e).message, { duration: 9000 }),
  })
  const ev = q.data
  if (q.isLoading) return <main className="p-8"><div className="h-60 animate-pulse rounded-2xl bg-card" /></main>
  if (!ev)
    return (
      <main className="p-8">
        <p role="alert">{q.error ? asApiError(q.error).message : 'Event not found.'}</p>
      </main>
    )
  const link = publicLink(ev.slug)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link)
      toast.success('Link copied.')
    } catch {
      toast.message(link)
    }
  }
  const whatsapp = `https://wa.me/?text=${encodeURIComponent(`🎟️ Tickets for ${ev.title} are on sale. ${eventDate(ev.starts_at)}, ${ev.venue}. Get yours here: ${link}`)}`
  const types = ev.ticket_types ?? []

  return (
    <main className="mx-auto max-w-5xl space-y-6 p-5 pb-24 sm:p-8">
      <header className="space-y-3">
        <Link href="/dashboard/events" className="text-sm text-muted-foreground hover:text-foreground">
          ← All events
        </Link>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{ev.title}</h1>
              <span className={`rounded-full px-2.5 py-1 text-xs ${STATUS[ev.status].cls}`}>{STATUS[ev.status].label}</span>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              {eventDate(ev.starts_at)} · {eventTime(ev.starts_at)} · {ev.venue}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href={`/dashboard/events/${ev.id}/check-in`} className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white">
              <ScanLine className="size-4" /> Check in tickets
            </Link>
            {owner && ev.status !== 'cancelled' && (
              <button onClick={() => setEditing(true)} className="flex items-center gap-2 rounded-xl border border-border px-4 py-2.5 text-sm">
                <Pencil className="size-4" /> Edit
              </button>
            )}
          </div>
        </div>
      </header>

      {ev.status === 'draft' && owner && (
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-blue-500/30 bg-blue-500/10 p-4">
          <p className="text-sm">This event is a draft. Check the details and ticket preview, then publish it to start selling.</p>
          <button onClick={() => status.mutate('published')} disabled={status.isPending} className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
            {status.isPending ? 'Publishing…' : 'Publish and start selling'}
          </button>
        </section>
      )}
      {ev.status === 'published' && (
        <section className="space-y-3 rounded-2xl border border-border bg-card p-5 oga-card">
          <p className="text-sm font-medium">Your ticket link</p>
          <div className="flex flex-wrap gap-2">
            <code className="min-w-0 flex-1 truncate rounded-xl bg-muted px-3 py-2.5 text-sm">{link}</code>
            <button onClick={copy} className="flex items-center gap-1.5 rounded-xl border border-border px-3 py-2.5 text-sm">
              <Copy className="size-4" /> Copy
            </button>
            <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 rounded-xl bg-[#25D366] px-3 py-2.5 text-sm font-semibold text-[#063B1D]">
              <Share2 className="size-4" /> WhatsApp
            </a>
            <a href={link} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 rounded-xl border border-border px-3 py-2.5 text-sm">
              <ExternalLink className="size-4" /> Open
            </a>
          </div>
        </section>
      )}

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Tickets sold" value={String(ev.tickets_sold)} />
        <Stat label="Checked in" value={`${ev.checked_in} / ${ev.tickets_sold}`} />
        <Stat label="You receive" value={ev.revenue ? naira(ev.revenue) : '₦0'} />
        <Stat label="Orders" value={String(ev.orders)} />
      </section>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0 space-y-6">
          <section className="rounded-2xl border border-border bg-card">
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
              <h2 className="font-semibold">Ticket types</h2>
              {owner && ev.status !== 'cancelled' && (
                <button onClick={() => setTypeEdit('new')} className="flex items-center gap-1.5 text-sm text-blue-400">
                  <Plus className="size-4" /> Add
                </button>
              )}
            </div>
            <ul>
              {types.map((t) => (
                <li key={t.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-5 py-3 first:border-t-0">
                  <div>
                    <p className="font-medium">
                      {t.name} {!t.is_active && <span className="text-xs text-muted-foreground">(hidden)</span>}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {naira(t.price)}
                      {t.price > 0 && ` (you receive about ${naira(priceOrder(t.price, ev.fee_mode).businessGets)} each)`} · {t.sold} sold of {t.quantity}
                      {t.held > 0 && ` · ${t.held} being paid for`}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="h-2 w-28 overflow-hidden rounded-full bg-muted" aria-hidden>
                      <div className="h-full bg-blue-500" style={{ width: `${Math.min(100, (t.sold / t.quantity) * 100)}%` }} />
                    </div>
                    {owner && ev.status !== 'cancelled' && (
                      <button onClick={() => setTypeEdit(t)} aria-label={`Edit ${t.name}`} className="rounded-lg p-2 hover:bg-muted">
                        <Pencil className="size-4" />
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </section>

          {((ev.menu_mode ?? 'none') !== 'none' && (ev.items ?? []).some((i) => i.is_active)) || (owner && ev.status !== 'cancelled') ? (
            <section className="rounded-2xl border border-border bg-card">
              <div className="flex items-center justify-between border-b border-border px-5 py-4">
                <h2 className="flex items-center gap-2 font-semibold">
                  <UtensilsCrossed className="size-4 text-blue-500" /> Food, drinks and more
                </h2>
                {owner && ev.status !== 'cancelled' && (
                  <button onClick={() => setMenuEdit(true)} className="flex items-center gap-1.5 text-sm text-blue-400">
                    {(ev.menu_mode ?? 'none') === 'none' ? <Plus className="size-4" /> : <Pencil className="size-4" />} {(ev.menu_mode ?? 'none') === 'none' ? 'Add' : 'Edit'}
                  </button>
                )}
              </div>
              {(ev.menu_mode ?? 'none') === 'none' ? (
                <p className="px-5 py-4 text-sm text-muted-foreground">
                  Optional. List the food and drinks at your event, let guests pick their meal, or sell extras with the ticket.
                </p>
              ) : (
                <MenuSummary items={ev.items ?? []} typeName={(tid) => types.find((t) => t.id === tid)?.name ?? 'Ticket'} />
              )}
            </section>
          ) : null}

          <section className="rounded-2xl border border-border bg-card">
            <h2 className="border-b border-border px-5 py-4 font-semibold">Buyers</h2>
            {orders.isLoading && <p className="p-5 text-sm text-muted-foreground">Loading…</p>}
            {orders.data?.length === 0 && <p className="p-8 text-center text-sm text-muted-foreground">No tickets sold yet.</p>}
            <ul>
              {(orders.data ?? []).map((o) => (
                <li key={o.reference} className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-5 py-3 first:border-t-0">
                  <div className="min-w-0">
                    <p className="font-medium">{o.buyer_name}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {o.summary} · {[o.buyer_phone, o.buyer_email].filter(Boolean).join(' · ')}
                    </p>
                    {o.extras && <p className="truncate text-xs text-muted-foreground">{o.extras}</p>}
                  </div>
                  <div className="text-right text-xs">
                    <p className="font-semibold tabular-nums">{o.subtotal ? naira(o.business_gets) : 'Free'}</p>
                    <p className="text-muted-foreground">
                      {o.checked_in}/{o.tickets} checked in
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          {owner && ev.status === 'published' && (
            <button
              onClick={() => window.confirm('Cancel this event? Ticket sales stop straight away. You will need to contact buyers about refunds yourself.') && status.mutate('cancelled')}
              className="text-sm text-red-400 hover:underline"
            >
              Cancel this event
            </button>
          )}
        </div>

        <aside className="min-w-0 space-y-2">
          <p className="text-sm font-medium">What buyers receive</p>
          <div className="flex justify-center rounded-2xl bg-[#E8EDF5] px-1 py-4 sm:p-5">
            <TicketCard
              businessName={business.data?.name ?? businessName}
              businessLogo={business.data?.logo_url ?? null}
              eventTitle={ev.title}
              startsAt={ev.starts_at}
              venue={ev.venue}
              holderName="Buyer's full name"
              typeName={types[0]?.name ?? 'Regular'}
              includes={includesPreview(ev, types[0]?.id)}
              seq={1}
              of={1}
              code="OGA-SAMP-LE00"
            />
          </div>
          <p className="text-xs text-muted-foreground">
            {business.data?.logo_url ? 'Your business logo and name come from Settings.' : 'Add your business logo in Settings so it appears on every ticket.'}
          </p>
        </aside>
      </div>

      {editing && <EditEventDialog ev={ev} onClose={() => setEditing(false)} />}
      {menuEdit && <MenuDialog ev={ev} onClose={() => setMenuEdit(false)} />}
      {typeEdit && <TicketTypeDialog eventId={ev.id} type={typeEdit === 'new' ? null : typeEdit} onClose={() => setTypeEdit(null)} />}
    </main>
  )
}

function includesPreview(ev: OgaEvent, typeId?: string) {
  if ((ev.menu_mode ?? 'none') === 'none' || !typeId) return undefined
  const out: string[] = []
  for (const i of ev.items ?? []) {
    if (!i.is_active || i.kind === 'paid' || out.includes(i.category)) continue
    if (i.ticket_type_ids.length === 0 || i.ticket_type_ids.includes(typeId)) out.push(i.category)
  }
  return out
}

function MenuDialog({ ev, onClose }: { ev: OgaEvent; onClose: () => void }) {
  const qc = useQueryClient()
  const [menu, setMenu] = useState<MenuDraft>(() => draftFromItems(ev.menu_mode, ev.items ?? []))
  const save = useMutation({
    mutationFn: () => saveEventItems(ev.id, { menu_mode: menu.mode, items: itemsFromDraft(menu) }),
    onSuccess: (res) => {
      toast.success(res.message ?? 'Saved.')
      void qc.invalidateQueries({ queryKey: ['events'] })
      onClose()
    },
    onError: (e) => toast.error(e instanceof Error && !('response' in e) ? e.message : asApiError(e).message),
  })
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-lg">
        <DialogTitle>Food, drinks and more</DialogTitle>
        <DialogDescription>
          {ev.tickets_sold > 0
            ? 'Changes apply to new buyers. People who already ordered keep what they chose.'
            : 'Buyers see this on the ticket page. Leave it off if there is nothing to list.'}
        </DialogDescription>
        <MenuEditor value={menu} onChange={setMenu} ticketTypes={(ev.ticket_types ?? []).map((t) => ({ key: t.id, name: t.name }))} />
        <button onClick={() => save.mutate()} disabled={save.isPending} className="h-11 rounded-xl bg-blue-600 font-semibold text-white disabled:opacity-40">
          {save.isPending ? 'Saving…' : 'Save'}
        </button>
      </DialogContent>
    </Dialog>
  )
}

function EditEventDialog({ ev, onClose }: { ev: OgaEvent; onClose: () => void }) {
  const qc = useQueryClient()
  const [title, setTitle] = useState(ev.title)
  const [venue, setVenue] = useState(ev.venue)
  const [starts, setStarts] = useState(toLocalInput(ev.starts_at))
  const [ends, setEnds] = useState(toLocalInput(ev.ends_at))
  const [salesEnd, setSalesEnd] = useState(toLocalInput(ev.sales_end_at))
  const [description, setDescription] = useState(ev.description ?? '')
  const [feeMode, setFeeMode] = useState<FeeMode>(ev.fee_mode ?? 'absorb')
  const save = useMutation({
    mutationFn: () =>
      updateEvent(ev.id, {
        fee_mode: feeMode,
        title,
        venue,
        description,
        starts_at: fromLocalInput(starts),
        ...(ends ? { ends_at: fromLocalInput(ends) } : { clear_ends_at: true }),
        ...(salesEnd ? { sales_end_at: fromLocalInput(salesEnd) } : { clear_sales_end_at: true }),
      }),
    onSuccess: (res) => {
      toast.success(res.message ?? 'Saved.')
      void qc.invalidateQueries({ queryKey: ['events'] })
      onClose()
    },
    onError: (e) => toast.error(asApiError(e).message),
  })
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-lg">
        <DialogTitle>Edit event</DialogTitle>
        <DialogDescription>Changes show on the ticket page straight away.</DialogDescription>
        <input className={input} value={title} onChange={(e) => setTitle(e.target.value)} aria-label="Event name" />
        <input className={input} value={venue} onChange={(e) => setVenue(e.target.value)} aria-label="Venue" />
        <div className="grid grid-cols-2 gap-3">
          <label className="text-xs text-muted-foreground">
            Starts
            <input className={input} type="datetime-local" value={starts} onChange={(e) => setStarts(e.target.value)} />
          </label>
          <label className="text-xs text-muted-foreground">
            Ends (optional)
            <input className={input} type="datetime-local" value={ends} onChange={(e) => setEnds(e.target.value)} />
          </label>
        </div>
        <label className="text-xs text-muted-foreground">
          Stop selling tickets at (optional; otherwise when the event starts)
          <input className={input} type="datetime-local" value={salesEnd} onChange={(e) => setSalesEnd(e.target.value)} />
        </label>
        <textarea className={`${input} h-24 py-2`} value={description} onChange={(e) => setDescription(e.target.value)} aria-label="About the event" />
        <FeeChoice value={feeMode} onChange={setFeeMode} examplePrice={ev.ticket_types?.find((t) => t.price > 0)?.price ?? 0} />
        {ev.tickets_sold > 0 && <p className="text-xs text-muted-foreground">A change applies to new buyers only.</p>}
        <button onClick={() => save.mutate()} disabled={save.isPending} className="h-11 rounded-xl bg-blue-600 font-semibold text-white disabled:opacity-40">
          {save.isPending ? 'Saving…' : 'Save changes'}
        </button>
      </DialogContent>
    </Dialog>
  )
}

function TicketTypeDialog({ eventId, type, onClose }: { eventId: string; type: EventTicketType | null; onClose: () => void }) {
  const qc = useQueryClient()
  const [name, setName] = useState(type?.name ?? '')
  const [price, setPrice] = useState(type ? String(type.price / 100) : '')
  const [quantity, setQuantity] = useState(type ? String(type.quantity) : '50')
  const [active, setActive] = useState(type?.is_active ?? true)
  const save = useMutation({
    mutationFn: () => {
      const body = { name: name.trim(), price: Math.round((Number(price) || 0) * 100), quantity: Number(quantity) || 0, is_active: active }
      return type ? updateTicketType(eventId, type.id, body) : addTicketType(eventId, body)
    },
    onSuccess: (res) => {
      toast.success(res.message ?? 'Saved.')
      void qc.invalidateQueries({ queryKey: ['events'] })
      onClose()
    },
    onError: (e) => toast.error(asApiError(e).message),
  })
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-sm">
        <DialogTitle>{type ? `Edit ${type.name}` : 'Add ticket type'}</DialogTitle>
        <DialogDescription>{type && type.sold > 0 ? 'A new price applies to new buyers only.' : 'Set to 0 for a free ticket.'}</DialogDescription>
        <input className={input} placeholder="Name, e.g. VIP" value={name} onChange={(e) => setName(e.target.value)} aria-label="Ticket name" />
        <div className="grid grid-cols-2 gap-3">
          <label className="text-xs text-muted-foreground">
            Price (₦)
            <input className={input} type="number" min={0} value={price} onChange={(e) => setPrice(e.target.value)} />
          </label>
          <label className="text-xs text-muted-foreground">
            Number available
            <input className={input} type="number" min={Math.max(1, (type?.sold ?? 0) + (type?.held ?? 0))} value={quantity} onChange={(e) => setQuantity(e.target.value)} />
          </label>
        </div>
        {type && (
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} /> Show on the ticket page
          </label>
        )}
        <button onClick={() => save.mutate()} disabled={save.isPending || !name.trim()} className="h-11 rounded-xl bg-blue-600 font-semibold text-white disabled:opacity-40">
          {save.isPending ? 'Saving…' : 'Save'}
        </button>
        <button onClick={onClose} className="flex items-center justify-center gap-1 text-sm text-muted-foreground">
          <X className="size-4" /> Close
        </button>
      </DialogContent>
    </Dialog>
  )
}

/** The owner chooses who pays the ₦100 OgaOS charge and Paystack's fee. */
function FeeChoice({ value, onChange, examplePrice }: { value: FeeMode; onChange: (m: FeeMode) => void; examplePrice: number }) {
  const price = examplePrice > 0 ? examplePrice : 500000
  const absorb = priceOrder(price, 'absorb')
  const passOn = priceOrder(price, 'pass_on')
  const options: { mode: FeeMode; title: string; line: string }[] = [
    {
      mode: 'absorb',
      title: 'I pay the fees',
      line: `Buyers pay ${naira(price)}. You receive about ${naira(absorb.businessGets)} after the ₦100 OgaOS charge and Paystack's fee.`,
    },
    {
      mode: 'pass_on',
      title: 'Buyers pay the fees',
      line: `Buyers pay ${naira(passOn.total)}. You receive your full ${naira(price)}.`,
    },
  ]
  return (
    <fieldset className="space-y-2">
      <legend className="mb-1 text-sm font-medium">Who pays the fees?</legend>
      {options.map((o) => (
        <label key={o.mode} className={`flex cursor-pointer gap-3 rounded-xl border p-3 ${value === o.mode ? 'border-blue-500 bg-blue-500/10' : 'border-border'}`}>
          <input type="radio" name="fee_mode" className="mt-1" checked={value === o.mode} onChange={() => onChange(o.mode)} />
          <span>
            <span className="block text-sm font-semibold">{o.title}</span>
            <span className="block text-xs text-muted-foreground">{o.line}</span>
          </span>
        </label>
      ))}
      <p className="text-[11px] text-muted-foreground">
        Example for a {naira(price)} ticket. Paystack&apos;s fee is 1.5%, plus ₦100 on payments of ₦2,500 or more, capped at ₦2,000. Money is paid by Paystack
        straight into your bank account, usually the next working day.
      </p>
    </fieldset>
  )
}
