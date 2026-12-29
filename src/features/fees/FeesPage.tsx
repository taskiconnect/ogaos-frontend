'use client'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { listCustomers } from '@/lib/api/business'
import { asApiError } from '@/lib/api/errors'
import {
  BILL_STATUS,
  createAgreement,
  getAgreement,
  getBill,
  getFeeSummary,
  listAgreements,
  listBills,
  monthLabel,
  naira,
  recordPayment,
  reversePayment,
  updateAgreement,
  type AgreementInput,
  type FeeAgreement,
  type FeeBill,
} from '@/lib/api/fees'
import type { Customer } from '@/lib/api/types'
import { lagosDay } from '@/lib/domain/dates'
import { useAuthStore } from '@/stores/authStore'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ChevronLeft, ChevronRight, Pause, Play, Plus, Undo2, X } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'

const input = 'h-11 w-full rounded-xl border border-border bg-background px-3 text-sm outline-none focus:border-blue-500'
const shiftMonth = (ym: string, n: number) => {
  const d = new Date(Date.UTC(Number(ym.slice(0, 4)), Number(ym.slice(5, 7)) - 1 + n, 1))
  return d.toISOString().slice(0, 7)
}
const ordinal = (n: number) => {
  const t = n % 100
  if (t >= 11 && t <= 13) return `${n}th`
  return `${n}${({ 1: 'st', 2: 'nd', 3: 'rd' } as Record<number, string>)[n % 10] ?? 'th'}`
}

function StatusPill({ b }: { b: FeeBill }) {
  const s = BILL_STATUS[b.status]
  return (
    <span className={`whitespace-nowrap rounded-full px-2.5 py-1 text-xs ${s.cls}`}>
      {b.status === 'overdue' && b.amount_paid > 0 ? 'Part-paid · overdue' : s.label}
    </span>
  )
}

export default function FeesPage() {
  const owner = useAuthStore((s) => s.user?.role) === 'owner'
  const [tab, setTab] = useState<'bills' | 'agreements'>('bills')
  const [creating, setCreating] = useState(false)
  return (
    <main className="mx-auto max-w-6xl space-y-6 p-5 pb-24 sm:p-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Monthly fees</h1>
          <p className="mt-1 text-sm text-muted-foreground">Customers who pay you every month, with a separate bill for each month.</p>
        </div>
        {owner && (
          <button onClick={() => setCreating(true)} className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-500">
            <Plus className="size-4" /> New monthly fee
          </button>
        )}
      </header>
      <nav className="flex gap-1 rounded-xl bg-muted/50 p-1 text-sm sm:w-fit" aria-label="Fee views">
        {(
          [
            ['bills', 'Bills'],
            ['agreements', 'Customers on monthly fees'],
          ] as const
        ).map(([k, label]) => (
          <button key={k} onClick={() => setTab(k)} className={`flex-1 rounded-lg px-4 py-2 ${tab === k ? 'bg-background font-semibold shadow' : 'text-muted-foreground'}`}>
            {label}
          </button>
        ))}
      </nav>
      {tab === 'bills' ? <Bills /> : <Agreements owner={owner} />}
      {creating && <AgreementDialog onClose={() => setCreating(false)} />}
    </main>
  )
}

function Bills() {
  const [period, setPeriod] = useState(lagosDay().slice(0, 7))
  const [status, setStatus] = useState('')
  const [open, setOpen] = useState<string | null>(null)
  const summary = useQuery({ queryKey: ['fees', 'summary', period], queryFn: () => getFeeSummary(period) })
  const bills = useQuery({ queryKey: ['fees', 'bills', period, status], queryFn: () => listBills({ period, status: status || undefined }) })
  const m = summary.data?.month
  const tiles = [
    { label: 'Billed', value: m ? naira(m.billed) : '—', hint: m ? `${m.bills} ${m.bills === 1 ? 'bill' : 'bills'}` : '' },
    { label: 'Collected', value: m ? naira(m.collected) : '—', hint: m ? `${m.paid} fully paid` : '', cls: 'text-emerald-400' },
    { label: 'Outstanding', value: m ? naira(m.outstanding) : '—', hint: m ? `${m.part_paid} part-paid` : '', cls: 'text-amber-400' },
    { label: 'Overdue', value: m ? naira(m.overdue_amount) : '—', hint: m ? `${m.overdue} ${m.overdue === 1 ? 'bill' : 'bills'}` : '', cls: 'text-red-400' },
  ]
  return (
    <>
      <div className="flex items-center gap-2">
        <button onClick={() => setPeriod(shiftMonth(period, -1))} className="rounded-lg border border-border p-2" aria-label="Previous month">
          <ChevronLeft className="size-4" />
        </button>
        <p className="min-w-40 text-center font-semibold">{monthLabel(period)}</p>
        <button onClick={() => setPeriod(shiftMonth(period, 1))} disabled={period >= lagosDay().slice(0, 7)} className="rounded-lg border border-border p-2 disabled:opacity-30" aria-label="Next month">
          <ChevronRight className="size-4" />
        </button>
        {summary.data && summary.data.all_time_overdue > 0 && (
          <span className="ml-auto hidden rounded-full bg-red-500/10 px-3 py-1.5 text-xs text-red-300 sm:block">
            {naira(summary.data.all_time_overdue)} overdue across all months
          </span>
        )}
      </div>
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {tiles.map((t) => (
          <article key={t.label} className="rounded-2xl border border-border bg-card p-4 oga-card">
            <p className="text-xs text-muted-foreground">{t.label}</p>
            <p className={`mt-2 text-xl font-semibold tracking-tight sm:text-2xl ${t.cls ?? ''}`}>{t.value}</p>
            <p className="mt-1 text-xs text-muted-foreground">{t.hint}</p>
          </article>
        ))}
      </section>
      <section className="rounded-2xl border border-border bg-card">
        <div className="flex gap-1 overflow-x-auto border-b border-border p-3 text-xs">
          {[
            ['', 'All'],
            ['unpaid', 'Unpaid'],
            ['overdue', 'Overdue'],
            ['part_paid', 'Part-paid'],
            ['paid', 'Paid'],
          ].map(([k, label]) => (
            <button key={k} onClick={() => setStatus(k)} className={`whitespace-nowrap rounded-full px-3 py-1.5 ${status === k ? 'bg-blue-600 text-white' : 'bg-muted text-muted-foreground'}`}>
              {label}
            </button>
          ))}
        </div>
        {/* Phones: one card per bill */}
        <ul className="sm:hidden">
          {(bills.data ?? []).map((b) => (
            <li key={b.id}>
              <button onClick={() => setOpen(b.id)} className="w-full border-t border-border px-4 py-3 text-left first:border-t-0">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-medium">{b.customer_name}</p>
                    <p className="text-xs text-muted-foreground">
                      {b.service_name} · {monthLabel(b.period).split(' ')[0]} · due{' '}
                      {new Date(`${b.due_date}T12:00:00Z`).toLocaleDateString('en-NG', { day: 'numeric', month: 'short' })}
                    </p>
                  </div>
                  <StatusPill b={b} />
                </div>
                <div className="mt-2 flex justify-between text-xs tabular-nums text-muted-foreground">
                  <span>Fee {naira(b.amount)}</span>
                  <span>Paid {naira(b.amount_paid)}</span>
                  <span className="font-semibold text-foreground">Owed {naira(b.outstanding)}</span>
                </div>
              </button>
            </li>
          ))}
        </ul>
        <div className="hidden overflow-x-auto sm:block">
          <table className="w-full text-left text-sm">
            <thead className="text-xs text-muted-foreground">
              <tr>
                {['Customer', 'Period', 'Fee', 'Paid', 'Outstanding', 'Status', ''].map((h) => (
                  <th key={h} className="whitespace-nowrap px-5 py-3 font-medium">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(bills.data ?? []).map((b) => (
                <tr key={b.id} className="cursor-pointer border-t border-border hover:bg-muted/40" onClick={() => setOpen(b.id)}>
                  <td className="px-5 py-3">
                    <p className="font-medium">{b.customer_name}</p>
                    <p className="text-xs text-muted-foreground">{b.service_name}</p>
                  </td>
                  <td className="whitespace-nowrap px-5 py-3">
                    {monthLabel(b.period).split(' ')[0]}
                    <p className="text-xs text-muted-foreground">Due {new Date(`${b.due_date}T12:00:00Z`).toLocaleDateString('en-NG', { day: 'numeric', month: 'short' })}</p>
                  </td>
                  <td className="whitespace-nowrap px-5 py-3 tabular-nums">{naira(b.amount)}</td>
                  <td className="whitespace-nowrap px-5 py-3 tabular-nums">{naira(b.amount_paid)}</td>
                  <td className="whitespace-nowrap px-5 py-3 font-medium tabular-nums">{naira(b.outstanding)}</td>
                  <td className="px-5 py-3">
                    <StatusPill b={b} />
                  </td>
                  <td className="px-5 py-3 text-right">
                    {b.outstanding > 0 && <span className="whitespace-nowrap rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white">Record payment</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div>
          {bills.isLoading && <p className="p-6 text-sm text-muted-foreground">Loading…</p>}
          {bills.isError && (
            <p role="alert" className="p-6 text-sm">
              {asApiError(bills.error).message}
            </p>
          )}
          {!bills.isLoading && !bills.isError && !bills.data?.length && (
            <p className="p-8 text-center text-sm text-muted-foreground">No bills for {monthLabel(period)}{status ? ' with this status' : ''}.</p>
          )}
        </div>
      </section>
      {open && <BillDialog id={open} onClose={() => setOpen(null)} />}
    </>
  )
}

function BillDialog({ id, onClose }: { id: string; onClose: () => void }) {
  const qc = useQueryClient()
  const owner = useAuthStore((s) => s.user?.role) === 'owner'
  const q = useQuery({ queryKey: ['fees', 'bill', id], queryFn: () => getBill(id) })
  const [amount, setAmount] = useState('')
  const [method, setMethod] = useState('cash')
  const [reference, setReference] = useState('')
  const [paidOn, setPaidOn] = useState(lagosDay())
  const after = (res: { message?: string }) => {
    toast.success(res.message ?? 'Saved.')
    setAmount('')
    setReference('')
    void qc.invalidateQueries({ queryKey: ['fees'] })
  }
  const pay = useMutation({
    mutationFn: () => recordPayment(id, { amount: Math.round(Number(amount) * 100), method, reference: reference || undefined, paid_on: paidOn }),
    onSuccess: after,
    onError: (e) => toast.error(asApiError(e).message),
  })
  const reverse = useMutation({
    mutationFn: ({ pid, reason }: { pid: string; reason: string }) => reversePayment(pid, reason),
    onSuccess: after,
    onError: (e) => toast.error(asApiError(e).message),
  })
  const b = q.data?.bill
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
        <DialogTitle>{b ? `${b.customer_name} · ${monthLabel(b.period)}` : 'Bill'}</DialogTitle>
        <DialogDescription>{b?.service_name}</DialogDescription>
        {b && (
          <>
            <div className="grid grid-cols-3 gap-2 text-center">
              {[
                ['Fee', naira(b.amount)],
                ['Paid', naira(b.amount_paid)],
                ['Outstanding', naira(b.outstanding)],
              ].map(([l, v]) => (
                <div key={l} className="rounded-xl bg-muted/50 p-3">
                  <p className="text-[11px] text-muted-foreground">{l}</p>
                  <p className="text-sm font-semibold tabular-nums">{v}</p>
                </div>
              ))}
            </div>
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <StatusPill b={b} />
              <span>
                Due {new Date(`${b.due_date}T12:00:00Z`).toLocaleDateString('en-NG', { dateStyle: 'medium' })}
                {b.reminders_sent > 0 && ` · ${b.reminders_sent} reminder${b.reminders_sent === 1 ? '' : 's'} sent`}
              </span>
            </div>
            {b.outstanding > 0 && (
              <section className="space-y-2 rounded-xl border border-border p-3">
                <p className="text-sm font-medium">Record a payment</p>
                <div className="grid grid-cols-2 gap-2">
                  <input className={input} inputMode="decimal" type="number" min={0} placeholder={`Amount (max ${naira(b.outstanding)})`} value={amount} onChange={(e) => setAmount(e.target.value)} />
                  <select className={input} value={method} onChange={(e) => setMethod(e.target.value)}>
                    <option value="cash">Cash</option>
                    <option value="transfer">Bank transfer</option>
                    <option value="pos">POS</option>
                    <option value="card">Card</option>
                    <option value="other">Other</option>
                  </select>
                  <input className={input} placeholder="Reference (optional)" value={reference} onChange={(e) => setReference(e.target.value)} />
                  <input className={input} type="date" max={lagosDay()} value={paidOn} onChange={(e) => setPaidOn(e.target.value)} />
                </div>
                <div className="flex gap-2">
                  <button onClick={() => setAmount(String(b.outstanding / 100))} className="h-11 rounded-xl border border-border px-3 text-xs">
                    Full amount
                  </button>
                  <button
                    onClick={() => pay.mutate()}
                    disabled={pay.isPending || !(Number(amount) > 0)}
                    className="h-11 flex-1 rounded-xl bg-blue-600 text-sm font-semibold text-white disabled:opacity-40"
                  >
                    {pay.isPending ? 'Saving…' : 'Save payment'}
                  </button>
                </div>
              </section>
            )}
            <section className="space-y-2">
              <p className="text-xs font-medium text-muted-foreground">Payments</p>
              {!(q.data?.payments ?? []).length && <p className="text-sm text-muted-foreground">No payments yet.</p>}
              {(q.data?.payments ?? []).map((p) => (
                <div key={p.id} className={`flex items-center justify-between gap-2 rounded-lg p-2.5 text-xs ${p.amount < 0 ? 'bg-red-500/5' : 'bg-muted/50'}`}>
                  <div>
                    <p className={`font-semibold tabular-nums ${p.reversed ? 'line-through opacity-60' : ''}`}>
                      {p.amount < 0 ? '−' : ''}
                      {naira(Math.abs(p.amount))} · {p.method}
                      {p.reference && ` · ${p.reference}`}
                    </p>
                    <p className="text-muted-foreground">
                      {new Date(`${p.paid_on}T12:00:00Z`).toLocaleDateString('en-NG', { dateStyle: 'medium' })} · {p.recorded_by}
                      {p.note && ` · ${p.note}`}
                    </p>
                  </div>
                  {owner && p.amount > 0 && !p.reversed && (
                    <button
                      onClick={() => {
                        const reason = window.prompt('Why is this payment being reversed?')
                        if (reason && reason.trim().length >= 3) reverse.mutate({ pid: p.id, reason })
                      }}
                      className="flex items-center gap-1 rounded-lg px-2 py-1 text-red-400 hover:bg-red-500/10"
                    >
                      <Undo2 className="size-3.5" /> Reverse
                    </button>
                  )}
                </div>
              ))}
            </section>
          </>
        )}
        {q.isLoading && <p className="text-sm text-muted-foreground">Loading…</p>}
      </DialogContent>
    </Dialog>
  )
}

function Agreements({ owner }: { owner: boolean }) {
  const [status, setStatus] = useState('active')
  const [editing, setEditing] = useState<FeeAgreement | null>(null)
  const q = useQuery({ queryKey: ['fees', 'agreements', status], queryFn: () => listAgreements({ status: status || undefined }) })
  return (
    <section className="rounded-2xl border border-border bg-card">
      <div className="flex gap-1 border-b border-border p-3 text-xs">
        {[
          ['active', 'Active'],
          ['paused', 'Paused'],
          ['cancelled', 'Cancelled'],
          ['', 'All'],
        ].map(([k, l]) => (
          <button key={k} onClick={() => setStatus(k)} className={`rounded-full px-3 py-1.5 ${status === k ? 'bg-blue-600 text-white' : 'bg-muted text-muted-foreground'}`}>
            {l}
          </button>
        ))}
      </div>
      <ul>
        {(q.data ?? []).map((a) => (
          <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-5 py-4 first:border-t-0">
            <div>
              <p className="font-medium">
                {a.customer_name} <span className="font-normal text-muted-foreground">· {a.service_name}</span>
              </p>
              <p className="text-xs text-muted-foreground">
                {naira(a.amount)} every month, due on the {ordinal(a.due_day)} · since {monthLabel(a.start_month)}
                {a.end_month && ` until ${monthLabel(a.end_month)}`}
              </p>
            </div>
            <div className="flex items-center gap-3">
              {a.outstanding > 0 && (
                <span className={`text-xs ${a.overdue_bills ? 'text-red-400' : 'text-amber-400'}`}>
                  {naira(a.outstanding)} owed{a.overdue_bills ? ` · ${a.overdue_bills} overdue` : ''}
                </span>
              )}
              {a.status !== 'active' && <span className="rounded-full bg-muted px-2.5 py-1 text-xs capitalize">{a.status}</span>}
              {owner && a.status !== 'cancelled' && (
                <button onClick={() => setEditing(a)} className="rounded-lg border border-border px-3 py-1.5 text-xs hover:bg-muted">
                  Manage
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>
      {q.isLoading && <p className="p-6 text-sm text-muted-foreground">Loading…</p>}
      {!q.isLoading && !q.data?.length && <p className="p-8 text-center text-sm text-muted-foreground">No monthly fees here yet.</p>}
      {editing && <AgreementDialog agreement={editing} onClose={() => setEditing(null)} />}
    </section>
  )
}

function AgreementDialog({ agreement, onClose }: { agreement?: FeeAgreement; onClose: () => void }) {
  const qc = useQueryClient()
  const editing = !!agreement
  const [customer, setCustomer] = useState<{ id: string; name: string } | null>(agreement ? { id: agreement.customer_id, name: agreement.customer_name } : null)
  const [term, setTerm] = useState('')
  const [service, setService] = useState(agreement?.service_name ?? '')
  const [amount, setAmount] = useState(agreement ? String(agreement.amount / 100) : '')
  const [dueDay, setDueDay] = useState(String(agreement?.due_day ?? 5))
  const [start, setStart] = useState(agreement?.start_month ?? lagosDay().slice(0, 7))
  const [end, setEnd] = useState(agreement?.end_month ?? '')
  const [remindOwner, setRemindOwner] = useState(agreement?.remind_owner ?? true)
  const [daysBefore, setDaysBefore] = useState(String(agreement?.remind_days_before ?? 3))
  const [remindCustomer, setRemindCustomer] = useState(agreement?.remind_customer ?? false)
  const found = useQuery({ queryKey: ['fees-customer-search', term], queryFn: () => listCustomers({ limit: 8, search: term }), enabled: !editing && term.trim().length >= 2 })
  const detail = useQuery({ queryKey: ['fees', 'agreement', agreement?.id], queryFn: () => getAgreement(agreement!.id), enabled: editing })

  const done = (res: { message?: string }) => {
    toast.success(res.message ?? 'Saved.')
    void qc.invalidateQueries({ queryKey: ['fees'] })
    onClose()
  }
  const body = (): AgreementInput => ({
    service_name: service.trim(),
    amount: Math.round(Number(amount) * 100),
    due_day: Number(dueDay),
    end_month: end,
    remind_owner: remindOwner,
    remind_days_before: Number(daysBefore),
    remind_customer: remindCustomer,
  })
  const save = useMutation({
    mutationFn: () => (editing ? updateAgreement(agreement!.id, body()) : createAgreement({ ...body(), customer_id: customer!.id, start_month: start })),
    onSuccess: done,
    onError: (e) => toast.error(asApiError(e).message),
  })
  const setStatus = useMutation({
    mutationFn: (status: FeeAgreement['status']) => updateAgreement(agreement!.id, { status }),
    onSuccess: done,
    onError: (e) => toast.error(asApiError(e).message),
  })

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
        <DialogTitle>{editing ? 'Manage monthly fee' : 'New monthly fee'}</DialogTitle>
        <DialogDescription>
          {editing ? 'Amount and due-day changes apply from the next bill. Existing bills keep their amounts.' : 'OgaOS creates a bill for each month and reminds you of unpaid ones.'}
        </DialogDescription>
        {customer ? (
          <div className="flex items-center justify-between rounded-xl border border-border p-3 text-sm">
            {customer.name}
            {!editing && (
              <button onClick={() => setCustomer(null)} aria-label="Change customer">
                <X className="size-4" />
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-2">
            <input className={input} placeholder="Search customer by name or phone" value={term} onChange={(e) => setTerm(e.target.value)} />
            {found.data?.data?.map((c: Customer) => (
              <button
                key={c.id}
                onClick={() => setCustomer({ id: c.id, name: `${c.first_name} ${c.last_name}`.trim() })}
                className="flex w-full justify-between rounded-xl border border-border p-3 text-left text-sm hover:bg-muted"
              >
                {c.first_name} {c.last_name}
                <span className="text-xs text-muted-foreground">{c.phone_number}</span>
              </button>
            ))}
          </div>
        )}
        <input className={input} placeholder="What is it for? e.g. School bus, Gym membership" value={service} maxLength={160} onChange={(e) => setService(e.target.value)} />
        <div className="grid grid-cols-2 gap-3">
          <label className="text-xs text-muted-foreground">
            Amount each month (₦)
            <input className={input} type="number" inputMode="decimal" min={1} value={amount} onChange={(e) => setAmount(e.target.value)} />
          </label>
          <label className="text-xs text-muted-foreground">
            Due on day
            <select className={input} value={dueDay} onChange={(e) => setDueDay(e.target.value)}>
              {Array.from({ length: 31 }, (_, i) => (
                <option key={i + 1} value={i + 1}>
                  {ordinal(i + 1)}
                  {i + 1 > 28 ? ' (or last day)' : ''}
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs text-muted-foreground">
            First month
            <input className={input} type="month" value={start} disabled={editing} onChange={(e) => setStart(e.target.value)} />
          </label>
          <label className="text-xs text-muted-foreground">
            Last month (optional)
            <input className={input} type="month" value={end} min={start} onChange={(e) => setEnd(e.target.value)} />
          </label>
        </div>
        <fieldset className="space-y-2 rounded-xl border border-border p-3 text-sm">
          <legend className="px-1 text-xs text-muted-foreground">Reminders (email and in-app)</legend>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={remindOwner} onChange={(e) => setRemindOwner(e.target.checked)} /> Remind me about unpaid bills
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={remindCustomer} onChange={(e) => setRemindCustomer(e.target.checked)} /> Also email the customer
          </label>
          <label className="flex items-center gap-2 text-xs text-muted-foreground">
            First reminder
            <select className="rounded-lg border border-border bg-background px-2 py-1" value={daysBefore} onChange={(e) => setDaysBefore(e.target.value)}>
              {[0, 1, 2, 3, 5, 7, 10, 14].map((d) => (
                <option key={d} value={d}>
                  {d === 0 ? 'on the due date' : `${d} day${d === 1 ? '' : 's'} before`}
                </option>
              ))}
            </select>
          </label>
          {remindCustomer && agreement && !agreement.customer_email && <p className="text-xs text-amber-300">This customer has no email address, so only you will be reminded.</p>}
        </fieldset>
        <button
          onClick={() => save.mutate()}
          disabled={save.isPending || !customer || !service.trim() || !(Number(amount) > 0)}
          className="h-11 rounded-xl bg-blue-600 font-semibold text-white disabled:opacity-40"
        >
          {save.isPending ? 'Saving…' : editing ? 'Save changes' : 'Start monthly fee'}
        </button>
        {editing && agreement && (
          <div className="flex gap-2 border-t border-border pt-3">
            {agreement.status === 'active' ? (
              <button onClick={() => setStatus.mutate('paused')} className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-border py-2.5 text-sm">
                <Pause className="size-4" /> Pause
              </button>
            ) : (
              <button onClick={() => setStatus.mutate('active')} className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-border py-2.5 text-sm">
                <Play className="size-4" /> Resume
              </button>
            )}
            <button
              onClick={() => window.confirm('Cancel this monthly fee? No new bills will be created. This cannot be undone.') && setStatus.mutate('cancelled')}
              className="flex-1 rounded-xl border border-red-500/40 py-2.5 text-sm text-red-400"
            >
              Cancel fee
            </button>
          </div>
        )}
        {editing && detail.data && (detail.data.bills ?? []).length > 0 && (
          <section className="space-y-1.5 border-t border-border pt-3">
            <p className="text-xs font-medium text-muted-foreground">Bills</p>
            {(detail.data.bills ?? []).slice(0, 12).map((b) => (
              <div key={b.id} className="flex items-center justify-between text-xs">
                <span>{monthLabel(b.period)}</span>
                <span className="tabular-nums">
                  {naira(b.amount_paid)} / {naira(b.amount)}
                </span>
                <StatusPill b={b} />
              </div>
            ))}
          </section>
        )}
      </DialogContent>
    </Dialog>
  )
}
