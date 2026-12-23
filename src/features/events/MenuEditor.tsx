'use client'
// The optional "Food, drinks and more" part of the event form. Organisers
// who leave it off see nothing else; the event works exactly as before.
import type { ItemInput, ItemKind, MenuMode, OwnerItem } from '@/lib/api/events'
import { groupItems } from '@/lib/api/events'
import { ChevronDown, Plus, Trash2, UtensilsCrossed } from 'lucide-react'
import { useId } from 'react'

const input = 'h-10 w-full rounded-lg border border-border bg-background px-3 text-sm outline-none focus:border-blue-500'

export type DraftItem = { id?: string; name: string; details: string; price: string; quantity: string; maxPerOrder: string }
export type DraftGroup = { key: string; name: string; kind: ItemKind; types: string[]; items: DraftItem[] }
export type MenuDraft = { mode: MenuMode; groups: DraftGroup[] }

let seq = 0
const key = () => `g${++seq}`
const blankItem = (): DraftItem => ({ name: '', details: '', price: '', quantity: '', maxPerOrder: '10' })

export const MODE_TEXT: Record<Exclude<MenuMode, 'none'>, { title: string; line: string }> = {
  included: { title: 'Part of the ticket', line: 'Food and drinks come with the ticket. Guests can still pick, for example, their main dish.' },
  separate: { title: 'Paid for separately', line: 'The ticket is entry only. Buyers add food and drinks to their order at your prices.' },
  mixed: { title: 'Some included, some extra', line: 'Some things come with the ticket; buyers can add more at a price.' },
}
export const KIND_TEXT: Record<ItemKind, { title: string; short: string }> = {
  included: { title: 'Comes with the ticket', short: 'Included' },
  choice: { title: 'Guests pick one', short: 'Guest picks one' },
  paid: { title: 'Costs extra', short: 'Extra cost' },
}
const allowed = (mode: MenuMode): ItemKind[] =>
  mode === 'included' ? ['included', 'choice'] : mode === 'separate' ? ['paid'] : ['included', 'choice', 'paid']

const STARTERS: Record<string, (mode: MenuMode) => DraftGroup[]> = {
  Party: (mode) => {
    const paid = mode === 'separate'
    const g = (name: string, kind: ItemKind, items: [string, string, string?][]): DraftGroup => ({
      key: key(),
      name,
      kind,
      types: [],
      items: items.map(([n, d, p]) => ({ ...blankItem(), name: n, details: d, price: p ?? '' })),
    })
    const out = [
      g('Small chops', paid ? 'paid' : 'included', [['Small chops pack', 'Puff-puff, samosa, spring roll, peppered gizzard', paid ? '2500' : undefined]]),
      g('Main dish', paid ? 'paid' : 'choice', paid ? [['Jollof rice and chicken', '', '5000'], ['Fried rice and chicken', '', '5000']] : [['Jollof rice and chicken', ''], ['Fried rice and chicken', '']]),
      g('Drinks', paid ? 'paid' : 'included', [['Soft drink or malt', '', paid ? '700' : undefined]]),
    ]
    if (mode === 'mixed') out.push(g('Extras', 'paid', [['Chapman (jug)', '', '3000'], ['Bottle of wine', '', '8000']]))
    return out
  },
  Conference: (mode) => {
    const paid = mode === 'separate'
    return [
      { key: key(), name: 'Lunch', kind: paid ? 'paid' : 'choice', types: [], items: [{ ...blankItem(), name: 'Rice and chicken', price: paid ? '4000' : '' }, { ...blankItem(), name: 'Vegetarian option', price: paid ? '4000' : '' }] },
      { key: key(), name: 'Tea break', kind: paid ? 'paid' : 'included', types: [], items: [{ ...blankItem(), name: 'Tea, coffee and snacks', price: paid ? '1500' : '' }] },
    ]
  },
}

/** Turns saved items into the editor's groups. */
export function draftFromItems(mode: MenuMode, items: OwnerItem[]): MenuDraft {
  return {
    mode,
    groups: groupItems(items.filter((i) => i.is_active)).map((g) => ({
      key: key(),
      name: g.category,
      kind: g.items[0]!.kind,
      types: g.items[0]!.ticket_type_ids ?? [],
      items: g.items.map((i) => ({
        id: i.id,
        name: i.name,
        details: i.details ?? '',
        price: i.price ? String(i.price / 100) : '',
        quantity: i.quantity ? String(i.quantity) : '',
        maxPerOrder: String(i.max_per_order || 10),
      })),
    })),
  }
}

/** Checks the draft and turns it into the API's item list. Throws a sentence for the organiser. */
export function itemsFromDraft(d: MenuDraft): ItemInput[] {
  if (d.mode === 'none') return []
  const out: ItemInput[] = []
  const names = new Set<string>()
  for (const g of d.groups) {
    const name = g.name.trim()
    if (!name) throw new Error('Give every group a name, like Food or Drinks.')
    if (names.has(name.toLowerCase())) throw new Error(`There are two groups called ${name}. Join them or rename one.`)
    names.add(name.toLowerCase())
    const items = g.items.filter((i) => i.name.trim())
    if (items.length === 0) throw new Error(`Add at least one item to ${name}, or remove the group.`)
    if (g.kind === 'choice' && items.length < 2) throw new Error(`Guests pick one from ${name}, so give at least two options.`)
    for (const i of items) {
      const item: ItemInput = { id: i.id, category: name, name: i.name.trim(), details: i.details.trim(), kind: g.kind }
      if (g.kind === 'paid') {
        const price = Math.round(Number(i.price) * 100)
        if (!Number.isFinite(price) || price < 10000) throw new Error(`Set a price of at least ₦100 for ${item.name}.`)
        item.price = price
        item.quantity = i.quantity.trim() ? Number(i.quantity) : null
        if (item.quantity !== null && (!Number.isInteger(item.quantity) || item.quantity < 1))
          throw new Error(`Enter how many ${item.name} there are, or leave it empty for no limit.`)
        item.max_per_order = Math.min(50, Math.max(1, Number(i.maxPerOrder) || 10))
      } else {
        item.ticket_type_ids = g.types
      }
      out.push(item)
    }
  }
  if (out.length === 0) throw new Error('Add at least one item, or choose that there is nothing to list.')
  return out
}

export function MenuEditor({
  value,
  onChange,
  ticketTypes,
}: {
  value: MenuDraft
  onChange: (d: MenuDraft) => void
  ticketTypes: { key: string; name: string }[]
}) {
  const uid = useId()
  const set = (patch: Partial<MenuDraft>) => onChange({ ...value, ...patch })
  const setGroup = (k: string, patch: Partial<DraftGroup>) => set({ groups: value.groups.map((g) => (g.key === k ? { ...g, ...patch } : g)) })
  const setItem = (k: string, i: number, patch: Partial<DraftItem>) =>
    set({ groups: value.groups.map((g) => (g.key === k ? { ...g, items: g.items.map((it, j) => (j === i ? { ...it, ...patch } : it)) } : g)) })
  const kinds = allowed(value.mode)
  const open = value.mode !== 'none'

  if (!open)
    return (
      <button
        type="button"
        onClick={() => set({ mode: 'included', groups: value.groups.length ? value.groups : [] })}
        className="flex w-full items-center gap-3 rounded-xl border border-dashed border-border p-3 text-left text-sm hover:border-blue-500"
      >
        <UtensilsCrossed className="size-5 shrink-0 text-blue-500" />
        <span>
          <span className="block font-medium">Add food, drinks and more (optional)</span>
          <span className="block text-xs text-muted-foreground">For parties and events where guests eat, drink or choose extras.</span>
        </span>
      </button>
    )

  return (
    <fieldset className="space-y-3 rounded-xl border border-border p-3">
      <legend className="flex items-center gap-2 px-1 text-sm font-medium">
        <UtensilsCrossed className="size-4 text-blue-500" /> Food, drinks and more
      </legend>
      <div className="space-y-2" role="radiogroup" aria-label="How food and drinks work">
        <p className="text-xs font-medium text-muted-foreground">Is the food and drink part of the ticket?</p>
        {(Object.keys(MODE_TEXT) as Exclude<MenuMode, 'none'>[]).map((m) => (
          <label key={m} className={`flex cursor-pointer gap-3 rounded-lg border p-2.5 ${value.mode === m ? 'border-blue-500 bg-blue-500/10' : 'border-border'}`}>
            <input
              type="radio"
              name={`${uid}-mode`}
              className="mt-1"
              checked={value.mode === m}
              onChange={() =>
                set({
                  mode: m,
                  // Groups that no longer fit the answer switch to the nearest kind.
                  groups: value.groups.map((g) => (allowed(m).includes(g.kind) ? g : { ...g, kind: m === 'separate' ? 'paid' : 'included' })),
                })
              }
            />
            <span>
              <span className="block text-sm font-semibold">{MODE_TEXT[m].title}</span>
              <span className="block text-xs text-muted-foreground">{MODE_TEXT[m].line}</span>
            </span>
          </label>
        ))}
      </div>

      {value.groups.length === 0 && (
        <div className="space-y-2 rounded-lg bg-muted/40 p-3 text-sm">
          <p>Start from a list and change it, or add your own groups.</p>
          <div className="flex flex-wrap gap-2">
            {Object.keys(STARTERS).map((s) => (
              <button key={s} type="button" onClick={() => set({ groups: STARTERS[s]!(value.mode) })} className="rounded-lg border border-border bg-background px-3 py-1.5 text-sm hover:border-blue-500">
                {s} list
              </button>
            ))}
          </div>
        </div>
      )}

      {value.groups.map((g) => (
        <div key={g.key} className="space-y-2 rounded-lg bg-muted/40 p-3">
          <div className="flex gap-2">
            <input className={input} value={g.name} maxLength={40} list={`${uid}-groups`} placeholder="Group, e.g. Food or Drinks" aria-label="Group name" onChange={(e) => setGroup(g.key, { name: e.target.value })} />
            <button type="button" onClick={() => set({ groups: value.groups.filter((x) => x.key !== g.key) })} aria-label={`Remove ${g.name || 'this group'}`} className="shrink-0 rounded-lg px-3 text-red-400 hover:bg-red-500/10">
              <Trash2 className="size-4" />
            </button>
          </div>
          {kinds.length > 1 && (
            <div className="relative">
              <select className={`${input} appearance-none pr-8`} value={g.kind} aria-label={`How guests get ${g.name || 'these'}`} onChange={(e) => setGroup(g.key, { kind: e.target.value as ItemKind })}>
                {kinds.map((k) => (
                  <option key={k} value={k}>
                    {KIND_TEXT[k].title}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2.5 top-3 size-4 text-muted-foreground" />
            </div>
          )}
          {g.kind !== 'paid' && ticketTypes.length > 1 && (
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <span className="text-muted-foreground">For</span>
              <button type="button" onClick={() => setGroup(g.key, { types: [] })} className={`rounded-full border px-2.5 py-1 ${g.types.length === 0 ? 'border-blue-500 bg-blue-500/10' : 'border-border'}`}>
                All tickets
              </button>
              {ticketTypes.map((t) => {
                const on = g.types.includes(t.key)
                return (
                  <button
                    key={t.key}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setGroup(g.key, { types: on ? g.types.filter((x) => x !== t.key) : [...g.types, t.key] })}
                    className={`rounded-full border px-2.5 py-1 ${on ? 'border-blue-500 bg-blue-500/10' : 'border-border'}`}
                  >
                    {t.name || 'Unnamed'} only
                  </button>
                )
              })}
            </div>
          )}
          {g.kind === 'choice' && <p className="text-xs text-muted-foreground">Each guest picks one when buying. You see the totals, so you know how much to prepare.</p>}
          {g.items.map((it, i) => (
            <div key={i} className="space-y-2 rounded-lg border border-border bg-background p-2.5">
              <div className="flex gap-2">
                <input className={input} value={it.name} maxLength={80} placeholder={g.kind === 'choice' ? 'Option, e.g. Jollof rice' : 'Item, e.g. Chapman'} aria-label="Item name" onChange={(e) => setItem(g.key, i, { name: e.target.value })} />
                <button type="button" onClick={() => setGroup(g.key, { items: g.items.filter((_, j) => j !== i) })} aria-label={`Remove ${it.name || 'item'}`} className="shrink-0 rounded-lg px-2.5 text-muted-foreground hover:bg-muted">
                  <Trash2 className="size-4" />
                </button>
              </div>
              <input className={input} value={it.details} maxLength={255} placeholder="Note (optional), e.g. with chicken or fish" aria-label="Note" onChange={(e) => setItem(g.key, i, { details: e.target.value })} />
              {g.kind === 'paid' && (
                <div className="grid grid-cols-3 gap-2">
                  <label className="text-[11px] text-muted-foreground">
                    Price (₦)
                    <input className={input} type="number" inputMode="decimal" min={100} value={it.price} onChange={(e) => setItem(g.key, i, { price: e.target.value })} />
                  </label>
                  <label className="text-[11px] text-muted-foreground">
                    How many (optional)
                    <input className={input} type="number" inputMode="numeric" min={1} placeholder="No limit" value={it.quantity} onChange={(e) => setItem(g.key, i, { quantity: e.target.value })} />
                  </label>
                  <label className="text-[11px] text-muted-foreground">
                    Most per order
                    <input className={input} type="number" inputMode="numeric" min={1} max={50} value={it.maxPerOrder} onChange={(e) => setItem(g.key, i, { maxPerOrder: e.target.value })} />
                  </label>
                </div>
              )}
            </div>
          ))}
          <button type="button" onClick={() => setGroup(g.key, { items: [...g.items, blankItem()] })} className="flex items-center gap-1.5 text-sm text-blue-500">
            <Plus className="size-4" /> {g.kind === 'choice' ? 'Add an option' : 'Add an item'}
          </button>
        </div>
      ))}
      <datalist id={`${uid}-groups`}>
        {['Food', 'Small chops', 'Main dish', 'Drinks', 'Lunch', 'Dessert', 'Entertainment', 'Extras'].map((n) => (
          <option key={n} value={n} />
        ))}
      </datalist>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => set({ groups: [...value.groups, { key: key(), name: '', kind: kinds[0]!, types: [], items: [blankItem()] }] })}
          className="flex items-center gap-1.5 text-sm font-medium text-blue-500"
        >
          <Plus className="size-4" /> Add a group
        </button>
        <button type="button" onClick={() => set({ mode: 'none' })} className="text-xs text-muted-foreground hover:text-foreground">
          No food or drinks to list
        </button>
      </div>
    </fieldset>
  )
}

/** The organiser's view: what is on offer and how much was chosen or sold. */
export function MenuSummary({ items, typeName }: { items: OwnerItem[]; typeName: (id: string) => string }) {
  const groups = groupItems(items.filter((i) => i.is_active))
  const naira = (k: number) => `₦${(k / 100).toLocaleString('en-NG', { maximumFractionDigits: 2 })}`
  return (
    <ul>
      {groups.map((g) => {
        const kind = g.items[0]!.kind
        const types = g.items[0]!.ticket_type_ids
        return (
          <li key={g.category} className="border-t border-border px-5 py-3 first:border-t-0">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="font-medium">{g.category}</p>
              <p className="text-xs text-muted-foreground">
                {KIND_TEXT[kind].short}
                {kind !== 'paid' && types.length > 0 && ` · ${types.map(typeName).join(', ')} only`}
              </p>
            </div>
            <ul className="mt-1.5 space-y-1">
              {g.items.map((i) => (
                <li key={i.id} className="flex justify-between gap-3 text-sm">
                  <span className="min-w-0 truncate text-muted-foreground">
                    {i.name}
                    {kind === 'paid' && ` · ${naira(i.price)}`}
                    {kind === 'paid' && i.quantity ? ` · ${Math.max(0, i.quantity - i.ordered - i.held)} left` : ''}
                  </span>
                  {kind !== 'included' && (
                    <span className="shrink-0 font-semibold tabular-nums">
                      {i.ordered} {kind === 'choice' ? 'chosen' : 'sold'}
                      {kind === 'paid' && i.revenue > 0 && <span className="font-normal text-muted-foreground"> · {naira(i.revenue)}</span>}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </li>
        )
      })}
    </ul>
  )
}
