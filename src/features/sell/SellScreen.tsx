'use client'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { listCustomers, listProducts } from '@/lib/api/business'
import { asApiError } from '@/lib/api/errors'
import { cancelSale, createSale } from '@/lib/api/finance'
import { getSellShortcuts, type ShortcutCustomer } from '@/lib/api/quicksale'
import type { Customer, Product, Sale } from '@/lib/api/types'
import { useAuthStore } from '@/stores/authStore'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Banknote,
  Check,
  CreditCard,
  Landmark,
  Loader2,
  Minus,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
  UserRound,
  X,
} from 'lucide-react'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { receiptText, whatsappLink } from './receipt'

/**
 * Quick sale: tap products, tap how they paid, done.
 * Customer, discount, part payment and note are optional, under "Options".
 */

type Line = { key: string; productId: string | null; name: string; unitPrice: number; quantity: number; maxQty: number | null; imageUrl?: string | null }
type Method = 'cash' | 'transfer' | 'pos'
type PickedCustomer = { id?: string; firstName: string; lastName: string; phone: string | null }

const METHODS: { value: Method; label: string; icon: React.ElementType; cls: string }[] = [
  { value: 'cash', label: 'Cash', icon: Banknote, cls: 'bg-emerald-600 hover:bg-emerald-500' },
  { value: 'transfer', label: 'Transfer', icon: Landmark, cls: 'bg-blue-600 hover:bg-blue-500' },
  { value: 'pos', label: 'POS', icon: CreditCard, cls: 'bg-violet-600 hover:bg-violet-500' },
]

const naira = (kobo: number) => `₦${(kobo / 100).toLocaleString('en-NG', { maximumFractionDigits: 2 })}`
const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('')
const TILE_COLOURS = ['bg-blue-500/20 text-blue-300', 'bg-emerald-500/20 text-emerald-300', 'bg-amber-500/20 text-amber-300', 'bg-violet-500/20 text-violet-300', 'bg-rose-500/20 text-rose-300', 'bg-cyan-500/20 text-cyan-300']
const colourFor = (s: string) => TILE_COLOURS[[...s].reduce((a, c) => a + c.charCodeAt(0), 0) % TILE_COLOURS.length]

const errMsg = (e: unknown) => asApiError(e).message || 'We could not record this sale. Please try again.'

export default function SellScreen() {
  const qc = useQueryClient()
  const businessName = useAuthStore((s) => s.user?.business?.name) ?? 'Our shop'
  const [search, setSearch] = useState('')
  const [debounced, setDebounced] = useState('')
  const [cart, setCart] = useState<Line[]>([])
  const [customer, setCustomer] = useState<PickedCustomer | null>(null)
  const [discount, setDiscount] = useState('') // naira
  const [paidNow, setPaidNow] = useState('') // naira; empty = full amount
  const [note, setNote] = useState('')
  const [optionsOpen, setOptionsOpen] = useState(false)
  const [done, setDone] = useState<{ sale: Sale; lines: Line[]; method: Method; customer: PickedCustomer | null } | null>(null)

  useEffect(() => {
    const t = setTimeout(() => setDebounced(search.trim()), 250)
    return () => clearTimeout(t)
  }, [search])

  const products = useQuery({
    queryKey: ['sell-products', debounced],
    queryFn: () => listProducts({ limit: 100, search: debounced || undefined }),
    staleTime: 60_000,
  })
  const shortcuts = useQuery({ queryKey: ['sell-shortcuts'], queryFn: getSellShortcuts, staleTime: 60_000 })
  const items: Product[] = (products.data?.data ?? []).filter((p) => p.is_active)

  const subtotal = cart.reduce((t, l) => t + l.unitPrice * l.quantity, 0)
  const discountKobo = Math.min(subtotal, Math.max(0, Math.round((Number(discount) || 0) * 100)))
  const total = subtotal - discountKobo
  const paidKobo = paidNow.trim() === '' ? total : Math.min(total, Math.max(0, Math.round((Number(paidNow) || 0) * 100)))
  const count = cart.reduce((t, l) => t + l.quantity, 0)
  const qtyOf = (id: string) => cart.find((l) => l.productId === id)?.quantity ?? 0

  const add = (p: { id: string; name: string; price: number; track_inventory: boolean; stock_quantity: number; image_url?: string | null }, qty = 1) => {
    const max = p.track_inventory ? Math.max(0, p.stock_quantity) : null
    setCart((prev) => {
      const existing = prev.find((l) => l.productId === p.id)
      const next = (existing?.quantity ?? 0) + qty
      if (max !== null && next > max) {
        toast.error(max === 0 ? `${p.name} is out of stock.` : `Only ${max} ${p.name} left in stock.`)
        return prev
      }
      if (existing) return prev.map((l) => (l.productId === p.id ? { ...l, quantity: next } : l))
      return [...prev, { key: p.id, productId: p.id, name: p.name, unitPrice: p.price, quantity: qty, maxQty: max, imageUrl: p.image_url }]
    })
  }
  const change = (key: string, delta: number) =>
    setCart((prev) =>
      prev
        .map((l) => {
          if (l.key !== key) return l
          const q = l.quantity + delta
          if (l.maxQty !== null && q > l.maxQty) {
            toast.error(`Only ${l.maxQty} ${l.name} left in stock.`)
            return l
          }
          return { ...l, quantity: q }
        })
        .filter((l) => l.quantity > 0),
    )

  const repeat = (c: ShortcutCustomer) => {
    setCustomer({ id: c.id, firstName: c.first_name, lastName: c.last_name, phone: c.phone_number })
    if (c.last_items.length === 0) {
      toast.message(`${c.first_name} selected.`)
      return
    }
    setCart(
      c.last_items.map((it, i) => ({
        key: it.product_id ?? `free-${i}`,
        productId: it.product_id,
        name: it.product_name,
        unitPrice: it.unit_price,
        quantity: it.quantity,
        maxQty: null, // stock is checked again by the server
      })),
    )
    toast.success(`${c.first_name}’s last order is in the basket. Check it, then tap how they paid.`)
  }

  const reset = () => {
    setCart([])
    setCustomer(null)
    setDiscount('')
    setPaidNow('')
    setNote('')
  }

  const sell = useMutation({
    mutationFn: async (method: Method) => {
      const sale = await createSale({
        payment_method: method,
        amount_paid: paidKobo,
        discount_amount: discountKobo || undefined,
        notes: note.trim() || undefined,
        items: cart.map((l) => ({
          product_id: l.productId ?? undefined,
          product_name: l.name,
          unit_price: l.unitPrice,
          quantity: l.quantity,
          discount: 0,
        })),
        ...(customer?.id
          ? { customer_id: customer.id }
          : customer && customer.firstName && customer.phone
            ? { walk_in_customer: { first_name: customer.firstName, last_name: customer.lastName, phone: customer.phone } }
            : {}),
      })
      if (!sale) throw new Error('We could not confirm the sale. Check your sales list before trying again.')
      return { sale, method }
    },
    onSuccess: ({ sale, method }) => {
      setDone({ sale, lines: cart, method, customer })
      reset()
      for (const k of ['sales', 'sales-summary', 'products', 'customers', 'debts', 'sell-products', 'sell-shortcuts']) {
        void qc.invalidateQueries({ queryKey: [k] })
      }
    },
    onError: (e) => toast.error(errMsg(e)),
  })

  if (done) return <SuccessScreen {...done} businessName={businessName} onNew={() => setDone(null)} />

  const recentProducts = shortcuts.data?.products ?? []
  const recentCustomers = shortcuts.data?.customers ?? []

  return (
    <main className="mx-auto max-w-6xl pb-[22rem] lg:pb-48">
      <div className="sticky top-16 z-10 space-y-3 bg-background/95 px-4 pb-3 pt-4 backdrop-blur sm:px-6">
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-2xl font-semibold tracking-tight">Sell</h1>
          <Link href="/dashboard/sales?new=1" className="text-xs text-muted-foreground underline-offset-4 hover:underline">
            Detailed sale form
          </Link>
        </div>
        <label className="relative block">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products"
            aria-label="Search products"
            className="h-12 w-full rounded-2xl border border-border bg-card pl-10 pr-10 text-base outline-none focus:border-blue-500"
          />
          {search && (
            <button onClick={() => setSearch('')} aria-label="Clear search" className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">
              <X className="size-4" />
            </button>
          )}
        </label>
      </div>

      {!debounced && (recentCustomers.length > 0 || recentProducts.length > 0) && (
        <section className="space-y-4 px-4 pt-2 sm:px-6">
          {recentCustomers.length > 0 && (
            <div>
              <p className="mb-2 text-xs font-medium text-muted-foreground">Recent customers · tap to repeat their last order</p>
              <div className="-mx-1 flex gap-3 overflow-x-auto px-1 pb-1">
                {recentCustomers.map((c) => {
                  const name = `${c.first_name} ${c.last_name}`.trim()
                  const active = customer?.id === c.id
                  return (
                    <button key={c.id} onClick={() => repeat(c)} className="flex w-16 shrink-0 flex-col items-center gap-1.5" aria-label={`Repeat ${name}'s last order`}>
                      <span className={`grid size-14 place-items-center rounded-full text-base font-semibold ring-2 ${active ? 'ring-blue-500' : 'ring-transparent'} ${colourFor(name)}`}>
                        {initials(name)}
                      </span>
                      <span className="w-full truncate text-center text-[11px]">{c.first_name}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          )}
          {recentProducts.length > 0 && (
            <div>
              <p className="mb-2 text-xs font-medium text-muted-foreground">Sold most</p>
              <div className="-mx-1 flex gap-3 overflow-x-auto px-1 pb-1">
                {recentProducts.map((p) => (
                  <button key={p.id} onClick={() => add(p)} className="flex w-16 shrink-0 flex-col items-center gap-1.5" aria-label={`Add ${p.name}`}>
                    <span className="relative grid size-14 place-items-center overflow-hidden rounded-full bg-card ring-1 ring-border">
                      {p.image_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={p.image_url} alt="" className="size-full object-cover" />
                      ) : (
                        <span className={`grid size-full place-items-center text-sm font-semibold ${colourFor(p.name)}`}>{initials(p.name)}</span>
                      )}
                      {qtyOf(p.id) > 0 && (
                        <span className="absolute -right-0.5 -top-0.5 grid size-5 place-items-center rounded-full bg-blue-600 text-[10px] font-bold text-white">{qtyOf(p.id)}</span>
                      )}
                    </span>
                    <span className="w-full truncate text-center text-[11px]">{p.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      <section className="px-4 pt-4 sm:px-6" aria-label="Products">
        {products.isLoading && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 8 }, (_, i) => (
              <div key={i} className="h-40 animate-pulse rounded-2xl bg-card" />
            ))}
          </div>
        )}
        {products.isError && (
          <p role="alert" className="rounded-xl border border-border p-4 text-sm">
            Products could not be loaded.{' '}
            <button className="text-blue-400" onClick={() => void products.refetch()}>
              Try again
            </button>
          </p>
        )}
        {!products.isLoading && items.length === 0 && !products.isError && (
          <div className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
            {debounced ? `No product matches “${debounced}”.` : 'Add your products once, then sell them here with a tap.'}
            <div className="mt-4">
              <Link href="/dashboard/products" className="rounded-xl bg-blue-600 px-4 py-2.5 font-semibold text-white">
                Add products
              </Link>
            </div>
          </div>
        )}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {items.map((p) => {
            const q = qtyOf(p.id)
            const out = p.track_inventory && p.stock_quantity <= 0
            return (
              <div key={p.id} className={`relative overflow-hidden rounded-2xl border bg-card transition ${q > 0 ? 'border-blue-500 ring-1 ring-blue-500' : 'border-border'} ${out ? 'opacity-50' : ''} oga-card`}>
                <button onClick={() => add(p)} disabled={out} className="block w-full text-left active:scale-[.98]" aria-label={`Add ${p.name}, ${naira(p.price)}`}>
                  <div className="aspect-[4/3] w-full bg-muted/40">
                    {p.image_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.image_url} alt="" loading="lazy" className="size-full object-cover" />
                    ) : (
                      <div className={`grid size-full place-items-center text-2xl font-semibold ${colourFor(p.name)}`}>{initials(p.name)}</div>
                    )}
                  </div>
                  <div className="p-3">
                    <p className="line-clamp-2 text-sm font-medium leading-snug">{p.name}</p>
                    <p className="mt-1 text-base font-semibold">{naira(p.price)}</p>
                    {p.track_inventory && (
                      <p className={`mt-0.5 text-[11px] ${out ? 'text-red-400' : p.stock_quantity <= p.low_stock_threshold ? 'text-amber-400' : 'text-muted-foreground'}`}>
                        {out ? 'Out of stock' : `${p.stock_quantity} in stock`}
                      </p>
                    )}
                  </div>
                </button>
                {q > 0 && (
                  <div className="absolute right-2 top-2 flex items-center gap-1 rounded-full bg-background/90 p-1 shadow">
                    <button onClick={() => change(p.id, -1)} aria-label={`Remove one ${p.name}`} className="grid size-7 place-items-center rounded-full hover:bg-muted">
                      <Minus className="size-3.5" />
                    </button>
                    <span className="min-w-5 text-center text-sm font-bold">{q}</span>
                    <button onClick={() => add(p)} aria-label={`Add one ${p.name}`} className="grid size-7 place-items-center rounded-full hover:bg-muted">
                      <Plus className="size-3.5" />
                    </button>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </section>

      {/* Basket and payment, fixed above the phone navigation bar */}
      <div className="fixed inset-x-0 bottom-16 md:bottom-0 z-30 border-t border-border bg-background/95 px-4 pb-7 pt-3 md:pb-3 backdrop-blur lg:left-72">
        <div className="mx-auto max-w-6xl">
          {cart.length === 0 ? (
            <p className="py-3 text-center text-sm text-muted-foreground">Tap a product to start a sale.</p>
          ) : (
            <>
              <details className="group mb-2">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3">
                  <span className="text-sm">
                    <span className="font-semibold">{count} {count === 1 ? 'item' : 'items'}</span>
                    {customer && <span className="text-muted-foreground"> · {customer.firstName}</span>}
                    <span className="ml-1 text-xs text-blue-400 group-open:hidden">Show</span>
                    <span className="ml-1 hidden text-xs text-blue-400 group-open:inline">Hide</span>
                  </span>
                  <span className="text-right">
                    {discountKobo > 0 && <span className="mr-2 text-xs text-muted-foreground line-through">{naira(subtotal)}</span>}
                    <span className="text-2xl font-bold tracking-tight">{naira(total)}</span>
                  </span>
                </summary>
                <ul className="mt-2 max-h-40 space-y-1 overflow-y-auto text-sm">
                  {cart.map((l) => (
                    <li key={l.key} className="flex items-center gap-2">
                      <span className="flex-1 truncate">{l.name}</span>
                      <button onClick={() => change(l.key, -1)} aria-label={`Remove one ${l.name}`} className="grid size-7 place-items-center rounded-full border border-border">
                        <Minus className="size-3" />
                      </button>
                      <span className="w-6 text-center tabular-nums">{l.quantity}</span>
                      <button onClick={() => change(l.key, 1)} aria-label={`Add one ${l.name}`} className="grid size-7 place-items-center rounded-full border border-border">
                        <Plus className="size-3" />
                      </button>
                      <span className="w-24 text-right tabular-nums">{naira(l.unitPrice * l.quantity)}</span>
                    </li>
                  ))}
                </ul>
                <button onClick={reset} className="mt-2 flex items-center gap-1.5 text-xs text-red-400">
                  <Trash2 className="size-3.5" /> Clear basket
                </button>
              </details>
              {paidKobo < total && (
                <p className="mb-2 rounded-lg bg-amber-500/10 px-3 py-1.5 text-xs text-amber-300">
                  Paying {naira(paidKobo)} now · {naira(total - paidKobo)} will be recorded as owed
                </p>
              )}
              <div className="flex gap-2">
                <button
                  onClick={() => setOptionsOpen(true)}
                  aria-label="Customer, discount and part payment"
                  className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl border border-border"
                >
                  <SlidersHorizontal className="size-5" />
                </button>
                {METHODS.map(({ value, label, icon: Icon, cls }) => (
                  <button
                    key={value}
                    disabled={sell.isPending}
                    onClick={() => sell.mutate(value)}
                    className={`flex h-14 flex-1 flex-col items-center justify-center rounded-2xl text-sm font-semibold text-white transition disabled:opacity-60 ${cls}`}
                  >
                    {sell.isPending && sell.variables === value ? <Loader2 className="size-5 animate-spin" /> : <Icon className="size-5" />}
                    {label}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      <OptionsSheet
        open={optionsOpen}
        onOpenChange={setOptionsOpen}
        customer={customer}
        setCustomer={setCustomer}
        discount={discount}
        setDiscount={setDiscount}
        paidNow={paidNow}
        setPaidNow={setPaidNow}
        note={note}
        setNote={setNote}
        total={total}
      />
    </main>
  )
}

function OptionsSheet(props: {
  open: boolean
  onOpenChange: (v: boolean) => void
  customer: PickedCustomer | null
  setCustomer: (c: PickedCustomer | null) => void
  discount: string
  setDiscount: (v: string) => void
  paidNow: string
  setPaidNow: (v: string) => void
  note: string
  setNote: (v: string) => void
  total: number
}) {
  const [term, setTerm] = useState('')
  const [walkIn, setWalkIn] = useState({ name: '', phone: '' })
  const found = useQuery({
    queryKey: ['sell-customer-search', term],
    queryFn: () => listCustomers({ limit: 8, search: term }),
    enabled: props.open && term.trim().length >= 2,
  })
  const input = 'h-11 w-full rounded-xl border border-border bg-background px-3 text-base outline-none focus:border-blue-500'

  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
        <DialogTitle>Sale options</DialogTitle>
        <DialogDescription>All optional. Close this and tap how they paid.</DialogDescription>

        <section className="space-y-2">
          <p className="text-sm font-medium">Customer</p>
          {props.customer ? (
            <div className="flex items-center justify-between rounded-xl border border-border p-3">
              <span className="flex items-center gap-2 text-sm">
                <UserRound className="size-4 text-blue-400" />
                {props.customer.firstName} {props.customer.lastName}
                {!props.customer.id && <span className="text-xs text-muted-foreground">(new)</span>}
              </span>
              <button onClick={() => props.setCustomer(null)} className="text-xs text-red-400">
                Remove
              </button>
            </div>
          ) : (
            <>
              <input className={input} placeholder="Search customers by name or phone" value={term} onChange={(e) => setTerm(e.target.value)} />
              {found.data?.data?.map((c: Customer) => (
                <button
                  key={c.id}
                  onClick={() => {
                    props.setCustomer({ id: c.id, firstName: c.first_name, lastName: c.last_name, phone: c.phone_number })
                    setTerm('')
                  }}
                  className="flex w-full items-center justify-between rounded-xl border border-border p-3 text-left text-sm hover:bg-muted"
                >
                  <span>
                    {c.first_name} {c.last_name}
                  </span>
                  <span className="text-xs text-muted-foreground">{c.phone_number}</span>
                </button>
              ))}
              <details className="rounded-xl border border-border p-3 text-sm">
                <summary className="cursor-pointer">New customer</summary>
                <div className="mt-3 space-y-2">
                  <input className={input} placeholder="Name" value={walkIn.name} onChange={(e) => setWalkIn({ ...walkIn, name: e.target.value })} />
                  <input className={input} placeholder="Phone number" inputMode="tel" value={walkIn.phone} onChange={(e) => setWalkIn({ ...walkIn, phone: e.target.value })} />
                  <button
                    disabled={!walkIn.name.trim() || walkIn.phone.replace(/\D/g, '').length < 10}
                    onClick={() => {
                      const [first, ...rest] = walkIn.name.trim().split(/\s+/)
                      props.setCustomer({ firstName: first, lastName: rest.join(' '), phone: walkIn.phone.trim() })
                      setWalkIn({ name: '', phone: '' })
                    }}
                    className="w-full rounded-xl bg-blue-600 py-2.5 font-semibold text-white disabled:opacity-40"
                  >
                    Use this customer
                  </button>
                </div>
              </details>
            </>
          )}
        </section>

        <div className="grid grid-cols-2 gap-3">
          <label className="space-y-1.5 text-sm">
            <span className="font-medium">Discount (₦)</span>
            <input className={input} inputMode="decimal" type="number" min={0} placeholder="0" value={props.discount} onChange={(e) => props.setDiscount(e.target.value)} />
          </label>
          <label className="space-y-1.5 text-sm">
            <span className="font-medium">Paying now (₦)</span>
            <input
              className={input}
              inputMode="decimal"
              type="number"
              min={0}
              placeholder={`Full: ${(props.total / 100).toLocaleString('en-NG')}`}
              value={props.paidNow}
              onChange={(e) => props.setPaidNow(e.target.value)}
            />
          </label>
        </div>
        {props.paidNow.trim() !== '' && !props.customer && (
          <p className="text-xs text-amber-300">Choose or add the customer so you know who owes the balance.</p>
        )}
        <label className="block space-y-1.5 text-sm">
          <span className="font-medium">Note</span>
          <input className={input} value={props.note} onChange={(e) => props.setNote(e.target.value)} placeholder="Optional" />
        </label>
        <button onClick={() => props.onOpenChange(false)} className="w-full rounded-xl bg-blue-600 py-3 font-semibold text-white">
          Done
        </button>
      </DialogContent>
    </Dialog>
  )
}

function SuccessScreen({
  sale,
  lines,
  method,
  customer,
  businessName,
  onNew,
}: {
  sale: Sale
  lines: Line[]
  method: Method
  customer: PickedCustomer | null
  businessName: string
  onNew: () => void
}) {
  const qc = useQueryClient()
  const [undone, setUndone] = useState(false)
  const label = METHODS.find((m) => m.value === method)?.label ?? method
  const text = receiptText({
    businessName,
    receiptNumber: sale.receipt_number || sale.sale_number,
    date: new Date(sale.created_at || Date.now()),
    lines: lines.map((l) => ({ name: l.name, quantity: l.quantity, unitPrice: l.unitPrice })),
    discount: sale.discount_amount,
    total: sale.total_amount,
    paid: sale.amount_paid,
    method: label,
    customerName: customer ? `${customer.firstName} ${customer.lastName}`.trim() : undefined,
  })
  const undo = useMutation({
    mutationFn: () => cancelSale(sale.id, 'Recorded by mistake (undone from quick sale)'),
    onSuccess: () => {
      setUndone(true)
      toast.success('Sale cancelled.')
      for (const k of ['sales', 'products', 'customers', 'debts', 'sell-products', 'sell-shortcuts']) void qc.invalidateQueries({ queryKey: [k] })
    },
    onError: (e) => toast.error(errMsg(e)),
  })

  return (
    <main className="flex min-h-[calc(100vh-4rem)] flex-col items-center justify-center px-6 pb-28 text-center">
      <div className={`grid size-28 place-items-center rounded-full ${undone ? 'bg-muted' : 'bg-emerald-500/15'} motion-safe:animate-[pop_.35s_ease-out]`}>
        <span className={`grid size-20 place-items-center rounded-full ${undone ? 'bg-muted-foreground/40' : 'bg-emerald-500'} text-white`}>
          {undone ? <X className="size-10" strokeWidth={3} /> : <Check className="size-11" strokeWidth={3} />}
        </span>
      </div>
      <p className="mt-6 text-sm text-muted-foreground">{undone ? 'Sale cancelled' : 'Sale recorded'}</p>
      <p className="mt-1 text-5xl font-bold tracking-tight">{naira(sale.total_amount)}</p>
      <p className="mt-2 text-sm text-muted-foreground">
        {sale.amount_paid >= sale.total_amount ? `Paid by ${label}` : `${naira(sale.amount_paid)} paid by ${label} · ${naira(sale.balance_due)} owed`}
        {customer && ` · ${customer.firstName}`}
      </p>
      <p className="mt-1 text-xs text-muted-foreground">Receipt {sale.receipt_number || sale.sale_number}</p>

      <div className="mt-10 w-full max-w-sm space-y-3">
        {!undone && (
          <a
            href={whatsappLink(text, customer?.phone)}
            target="_blank"
            rel="noopener noreferrer"
            className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-[#25D366] text-base font-semibold text-[#063b1d]"
          >
            <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden>
              <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.3.1-.2 0-.3 0-.5l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.7.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.1-1.2l-.4-.2Z" />
            </svg>
            Share receipt on WhatsApp
          </a>
        )}
        <button onClick={onNew} className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-blue-600 text-base font-semibold text-white">
          <Plus className="size-5" /> New sale
        </button>
        <div className="flex justify-center gap-6 pt-2 text-sm">
          <Link href="/dashboard/sales" className="text-muted-foreground hover:text-foreground">
            View sales
          </Link>
          {!undone && (
            <button
              onClick={() => {
                if (window.confirm('Cancel this sale? Use this only if it was recorded by mistake.')) undo.mutate()
              }}
              disabled={undo.isPending}
              className="text-red-400 disabled:opacity-50"
            >
              {undo.isPending ? 'Cancelling…' : 'Undo sale'}
            </button>
          )}
        </div>
      </div>
    </main>
  )
}
