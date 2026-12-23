'use client'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Banknote, Flag, Search, Users } from 'lucide-react'
import Link from 'next/link'
import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import api from '@/lib/api/adminClient'
import { asApiError } from '@/lib/api/errors'
import { AUDIENCES, CHANNELS, naira, percent, shortDate, type Balance, type CommissionStatus, type Payout, type Referral } from '@/lib/api/affiliate'
import { useAdminAuthStore } from '@/stores/adminAuthStore'

const card = 'rounded-2xl border border-white/10 bg-[rgba(255,255,255,0.03)]'
const btn = 'inline-flex min-h-10 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold text-white disabled:opacity-50'
const primary = `${btn} bg-primary hover:bg-primary/90`
const ghost = `${btn} border border-white/15 hover:bg-white/5`
const danger = `${btn} border border-red-500/30 bg-red-500/10 text-red-300 hover:bg-red-500/20`
const input = 'w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-sm text-white placeholder-gray-500 focus:border-white/25 focus:outline-none'

type Status = 'pending' | 'approved' | 'rejected' | 'suspended'
const STATUS: Record<Status, { label: string; cls: string }> = {
  pending: { label: 'Waiting for review', cls: 'bg-blue-500/10 text-blue-300 border-blue-500/20' },
  approved: { label: 'Approved', cls: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20' },
  rejected: { label: 'Declined', cls: 'bg-gray-500/10 text-gray-400 border-gray-500/20' },
  suspended: { label: 'Paused', cls: 'bg-red-500/10 text-red-300 border-red-500/20' },
}

type Row = {
  id: string
  status: Status
  first_name: string
  last_name: string
  email: string
  phone: string
  state: string
  city: string
  code: string | null
  created_at: string
  signups: number
  paying: number
  earned: number
  available: number
  flags: number
  last_login_at: string | null
}

type AdminCommission = {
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

type Detail = Omit<Row, 'signups' | 'paying' | 'earned' | 'available' | 'flags'> & {
  address: string
  channels: string
  audience: string
  social_links: string
  motivation: string
  commission_rate_bps: number | null
  commission_months: number | null
  bank_name: string
  account_number: string
  account_name: string
  bank_updated_at: string | null
  password_set_at: string | null
  terms_accepted_at: string | null
  review_note: string
  reviewed_at: string | null
  approved_at: string | null
  balance: Balance
  referrals: Referral[] | null
  commissions: AdminCommission[] | null
  payouts: Payout[] | null
}

type Settings = { commission_rate_bps: number; first_payment_only: boolean; commission_months: number; hold_days: number; min_payout: number }

const errMsg = (e: unknown) => asApiError(e).message || 'Request failed.'

function Badge({ status }: { status: Status }) {
  return <span className={`rounded-full border px-2 py-0.5 text-[11px] font-bold uppercase ${STATUS[status].cls}`}>{STATUS[status].label}</span>
}

// ─── List ─────────────────────────────────────────────────────────────────────

export function AdminAffiliatesPage() {
  const { user } = useAdminAuthStore()
  const [status, setStatus] = useState<'' | Status>('pending')
  const [q, setQ] = useState('')
  const list = useQuery({
    queryKey: ['admin-affiliates', status, q],
    queryFn: async () =>
      (await api.get<{ data: Row[] | null; counts: Record<string, number> }>('/api/admin/affiliates', { params: { status, q } })).data,
  })
  if (!user) return null
  const counts = list.data?.counts ?? {}
  const rows = list.data?.data ?? []
  const tabs: { value: '' | Status; label: string }[] = [
    { value: 'pending', label: 'Applications' },
    { value: 'approved', label: 'Approved' },
    { value: 'suspended', label: 'Paused' },
    { value: 'rejected', label: 'Declined' },
    { value: '', label: 'All' },
  ]
  return (
    <main className="space-y-6 p-4 pb-20 text-white sm:p-6 lg:p-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Affiliates</h1>
          <p className="mt-1 text-sm text-gray-400">Review applications, follow referrals and pay commissions.</p>
        </div>
        <Link href="/admin/dashboard/affiliates/payouts" className={primary}>
          <Banknote className="size-4" /> Payouts and settings
        </Link>
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Affiliate status">
          {tabs.map((t) => (
            <button
              key={t.value || 'all'}
              role="tab"
              aria-selected={status === t.value}
              onClick={() => setStatus(t.value)}
              className={`rounded-xl border px-3 py-2 text-xs font-semibold ${status === t.value ? 'border-primary bg-primary text-white' : 'border-white/10 bg-white/5 text-gray-400 hover:border-white/20'}`}
            >
              {t.label}
              {t.value && counts[t.value] ? <span className="ml-1.5 opacity-80">{counts[t.value]}</span> : null}
            </button>
          ))}
        </div>
        <div className="relative lg:ml-auto lg:w-80">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-500" />
          <input className={`${input} pl-9`} placeholder="Search name, email, phone or code" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      </div>

      <div className={`${card} overflow-hidden`}>
        {list.isLoading ? (
          <p className="p-10 text-center text-sm text-gray-500">Loading…</p>
        ) : list.isError ? (
          <p className="p-10 text-center text-sm text-red-300">
            {errMsg(list.error)} <button className="underline" onClick={() => list.refetch()}>Try again</button>
          </p>
        ) : rows.length === 0 ? (
          <div className="p-14 text-center">
            <Users className="mx-auto size-9 text-gray-600" />
            <p className="mt-3 text-gray-400">{status === 'pending' ? 'No applications waiting.' : 'No affiliates here yet.'}</p>
          </div>
        ) : (
          <ul className="divide-y divide-white/5">
            {rows.map((r) => (
              <li key={r.id}>
                <Link href={`/admin/dashboard/affiliates/${r.id}`} className="flex flex-wrap items-center gap-4 px-5 py-4 hover:bg-white/[0.02]">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold">{r.first_name} {r.last_name}</span>
                      <Badge status={r.status} />
                      {r.code && <span className="font-mono text-xs text-gray-400">{r.code}</span>}
                      {r.flags > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-orange-500/15 px-2 py-0.5 text-[11px] font-semibold text-orange-200">
                          <Flag className="size-3" /> {r.flags} to check
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 truncate text-xs text-gray-500">
                      {r.email} · {r.phone} · {[r.city, r.state].filter(Boolean).join(', ')} · applied {shortDate(r.created_at)}
                    </p>
                  </div>
                  {r.status !== 'pending' && (
                    <dl className="grid grid-cols-3 gap-6 text-right text-xs">
                      <div><dt className="text-gray-500">Sign-ups</dt><dd className="font-semibold">{r.signups}</dd></div>
                      <div><dt className="text-gray-500">Paying</dt><dd className="font-semibold">{r.paying}</dd></div>
                      <div><dt className="text-gray-500">Earned</dt><dd className="font-semibold">{naira(r.earned)}</dd></div>
                    </dl>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  )
}

// ─── One affiliate ────────────────────────────────────────────────────────────

const commissionText: Record<CommissionStatus, string> = {
  pending: 'Waiting', available: 'Ready to pay', in_payment: 'Being sent', paid: 'Paid', held: 'On hold', cancelled: 'Cancelled',
}

export function AdminAffiliateDetailPage({ id }: { id: string }) {
  const { user } = useAdminAuthStore()
  const qc = useQueryClient()
  const q = useQuery({
    queryKey: ['admin-affiliate', id],
    queryFn: async () => (await api.get<{ data: Detail }>(`/api/admin/affiliates/${id}`)).data.data,
  })
  const [note, setNote] = useState('')
  const [terms, setTerms] = useState<{ rate: string; months: string; code: string } | null>(null)
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['admin-affiliate', id] })
    qc.invalidateQueries({ queryKey: ['admin-affiliates'] })
  }
  const act = useMutation({
    mutationFn: async ({ path, body }: { path: string; body?: unknown }) => (await api.post(`/api/admin/affiliates/${path}`, body ?? {})).data,
    onSuccess: (_d, v) => {
      const done: Record<string, string> = {
        approve: 'Approved. We have emailed them a link to set up their account.',
        reject: 'Application declined. We have emailed them.',
        suspend: 'Affiliate paused and signed out.',
        reactivate: 'Affiliate active again.',
        'resend-invite': 'New set-up link sent.',
      }
      toast.success(done[v.path.split('/').pop() ?? ''] ?? 'Done.')
      setNote('')
      refresh()
    },
    onError: (e) => toast.error(errMsg(e)),
  })
  const saveTerms = useMutation({
    mutationFn: async () => {
      if (!terms) return
      const rate = terms.rate.trim() === '' ? null : Math.round(Number(terms.rate) * 100)
      const months = terms.months.trim() === '' ? null : Number(terms.months)
      await api.patch(`/api/admin/affiliates/${id}`, { commission_rate_bps: rate, commission_months: months, code: terms.code })
    },
    onSuccess: () => {
      toast.success('Terms saved.')
      setTerms(null)
      refresh()
    },
    onError: (e) => toast.error(errMsg(e)),
  })

  if (!user) return null
  if (q.isLoading) return <p className="p-10 text-gray-400">Loading…</p>
  if (q.isError || !q.data)
    return (
      <p className="p-10 text-red-300">
        {errMsg(q.error)} <button className="underline" onClick={() => q.refetch()}>Try again</button>
      </p>
    )
  const d = q.data
  const channels = d.channels ? d.channels.split(',').map((c) => CHANNELS.find((x) => x.value === c)?.label ?? c) : []
  const audience = AUDIENCES.find((a) => a.value === d.audience)?.label
  const busy = act.isPending

  return (
    <main className="space-y-6 p-4 pb-20 text-white sm:p-6 lg:p-10">
      <Link href="/admin/dashboard/affiliates" className="inline-flex items-center gap-2 text-sm text-gray-400 hover:text-white">
        <ArrowLeft className="size-4" /> All affiliates
      </Link>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{d.first_name} {d.last_name}</h1>
            <Badge status={d.status} />
          </div>
          <p className="mt-1 text-sm text-gray-400">
            {d.email} · {d.phone} · applied {shortDate(d.created_at)}
            {d.code && <> · code <span className="font-mono text-white">{d.code}</span></>}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {(d.status === 'pending' || d.status === 'rejected') && (
            <button className={primary} disabled={busy} onClick={() => act.mutate({ path: `${id}/approve` })}>Approve</button>
          )}
          {d.status === 'approved' && (
            <>
              {!d.password_set_at && <button className={ghost} disabled={busy} onClick={() => act.mutate({ path: `${id}/resend-invite` })}>Resend set-up link</button>}
              <button className={danger} disabled={busy} onClick={() => confirm('Pause this affiliate? They will be signed out and new commissions will be held.') && act.mutate({ path: `${id}/suspend` })}>Pause</button>
            </>
          )}
          {d.status === 'suspended' && <button className={primary} disabled={busy} onClick={() => act.mutate({ path: `${id}/reactivate` })}>Reactivate</button>}
        </div>
      </div>

      {d.status === 'pending' && (
        <section className={`${card} p-5`}>
          <h2 className="font-semibold">Decline this application</h2>
          <p className="mt-1 text-xs text-gray-500">They get a polite email. The note is for your team only.</p>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <input className={input} placeholder="Internal note (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
            <button className={danger} disabled={busy} onClick={() => act.mutate({ path: `${id}/reject`, body: { note } })}>Decline</button>
          </div>
        </section>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <section className={`${card} p-5`}>
          <h2 className="font-semibold">Application</h2>
          <dl className="mt-3 space-y-3 text-sm">
            <div><dt className="text-gray-500">Location</dt><dd>{[d.address, d.city, d.state].filter(Boolean).join(', ') || '—'}</dd></div>
            <div><dt className="text-gray-500">Will share on</dt><dd>{channels.join(', ') || '—'}</dd></div>
            <div><dt className="text-gray-500">Audience</dt><dd>{audience ?? '—'}</dd></div>
            <div><dt className="text-gray-500">Links</dt><dd className="break-words">{d.social_links || '—'}</dd></div>
            <div><dt className="text-gray-500">How they will promote OgaOS</dt><dd className="whitespace-pre-wrap text-gray-200">{d.motivation}</dd></div>
            {d.review_note && <div><dt className="text-gray-500">Review note</dt><dd>{d.review_note}</dd></div>}
          </dl>
        </section>
        <section className={`${card} p-5`}>
          <h2 className="font-semibold">Account</h2>
          <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
            <div><dt className="text-gray-500">Approved</dt><dd>{shortDate(d.approved_at)}</dd></div>
            <div><dt className="text-gray-500">Account set up</dt><dd>{d.password_set_at ? shortDate(d.password_set_at) : 'Not yet'}</dd></div>
            <div><dt className="text-gray-500">Last sign-in</dt><dd>{shortDate(d.last_login_at)}</dd></div>
            <div><dt className="text-gray-500">Terms accepted</dt><dd>{shortDate(d.terms_accepted_at)}</dd></div>
            <div className="col-span-2"><dt className="text-gray-500">Payout account</dt><dd>{d.bank_name ? `${d.account_name}, ${d.bank_name} ${d.account_number} (changed ${shortDate(d.bank_updated_at)})` : 'Not added yet'}</dd></div>
          </dl>
          {d.status !== 'pending' && d.status !== 'rejected' && (
            <div className="mt-4 border-t border-white/10 pt-4">
              {terms ? (
                <form
                  className="grid gap-3 sm:grid-cols-3"
                  onSubmit={(e) => {
                    e.preventDefault()
                    saveTerms.mutate()
                  }}
                >
                  <label className="text-xs text-gray-400">Commission %<input className={`${input} mt-1`} inputMode="decimal" placeholder="Default" value={terms.rate} onChange={(e) => setTerms({ ...terms, rate: e.target.value })} /></label>
                  <label className="text-xs text-gray-400">Months<input className={`${input} mt-1`} inputMode="numeric" placeholder="Default" value={terms.months} onChange={(e) => setTerms({ ...terms, months: e.target.value })} /></label>
                  <label className="text-xs text-gray-400">Code<input className={`${input} mt-1 font-mono uppercase`} value={terms.code} onChange={(e) => setTerms({ ...terms, code: e.target.value.toUpperCase() })} /></label>
                  <p className="text-xs text-gray-500 sm:col-span-3">Leave % or months empty to use the programme default. Months only matter when the programme pays on every payment, not the first payment only. Changing the code stops the old code and links from working.</p>
                  <div className="flex gap-2 sm:col-span-3">
                    <button className={primary} disabled={saveTerms.isPending}>Save terms</button>
                    <button type="button" className={ghost} onClick={() => setTerms(null)}>Cancel</button>
                  </div>
                </form>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
                  <p className="text-gray-300">
                    {d.commission_rate_bps == null && d.commission_months == null
                      ? 'Uses the programme terms'
                      : `Own terms: ${d.commission_rate_bps != null ? percent(d.commission_rate_bps) : 'programme %'} for ${d.commission_months != null ? `${d.commission_months} months` : 'the programme period'}`}
                  </p>
                  <button
                    className={ghost}
                    onClick={() => setTerms({ rate: d.commission_rate_bps != null ? String(d.commission_rate_bps / 100) : '', months: d.commission_months != null ? String(d.commission_months) : '', code: d.code ?? '' })}
                  >
                    Edit terms
                  </button>
                </div>
              )}
            </div>
          )}
        </section>
      </div>

      {d.status !== 'pending' && (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {([['Waiting', d.balance.pending], ['Ready to pay', d.balance.available], ['Being sent', d.balance.in_payment], ['Paid', d.balance.paid], ['On hold', d.balance.held]] as const).map(([l, v]) => (
              <div key={l} className={`${card} p-4`}>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">{l}</p>
                <p className="mt-1 text-xl font-bold">{naira(v)}</p>
              </div>
            ))}
          </div>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">Referred businesses ({d.referrals?.length ?? 0})</h2>
            {!d.referrals?.length ? (
              <p className={`${card} p-5 text-sm text-gray-500`}>No referrals yet.</p>
            ) : (
              <div className={`${card} overflow-x-auto`}>
                <table className="w-full min-w-[640px] text-left text-sm">
                  <thead className="border-b border-white/10 text-xs uppercase tracking-wider text-gray-400">
                    <tr>
                      <th scope="col" className="px-4 py-3">Business</th>
                      <th scope="col" className="px-4 py-3">Joined</th>
                      <th scope="col" className="px-4 py-3">Package</th>
                      <th scope="col" className="px-4 py-3 text-right">Earned</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {d.referrals.map((r) => (
                      <tr key={r.business_id}>
                        <th scope="row" className="px-4 py-3 font-medium">
                          <Link className="hover:underline" href={`/admin/dashboard/businesses/${r.business_id}`}>{r.name}</Link>
                          {r.flag && <span className="mt-1 flex items-center gap-1 text-xs font-normal text-orange-200"><Flag className="size-3" /> {r.flag}</span>}
                        </th>
                        <td className="px-4 py-3 text-gray-300">{shortDate(r.joined_at)}</td>
                        <td className="px-4 py-3 text-gray-300">{r.plan}</td>
                        <td className="px-4 py-3 text-right font-semibold">{naira(r.earned)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <CommissionsTable rows={d.commissions ?? []} onChange={refresh} />

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">Payouts</h2>
            {!d.payouts?.length ? (
              <p className={`${card} p-5 text-sm text-gray-500`}>No payouts yet.</p>
            ) : (
              <ul className={`${card} divide-y divide-white/5`}>
                {d.payouts.map((p) => <PayoutItem key={p.id} p={p} />)}
              </ul>
            )}
          </section>
        </>
      )}
    </main>
  )
}

function CommissionsTable({ rows, onChange }: { rows: AdminCommission[]; onChange: () => void }) {
  const act = useMutation({
    mutationFn: async ({ id, action, note }: { id: string; action: 'hold' | 'release' | 'cancel'; note: string }) =>
      api.post(`/api/admin/affiliates/commissions/${id}/${action}`, { note }),
    onSuccess: () => {
      toast.success('Commission updated.')
      onChange()
    },
    onError: (e) => toast.error(errMsg(e)),
  })
  const run = (id: string, action: 'hold' | 'release' | 'cancel') => {
    const note = window.prompt(action === 'release' ? 'Note (optional): why is this fine?' : 'Reason (the affiliate sees this):') ?? null
    if (note === null) return
    act.mutate({ id, action, note })
  }
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold">Commissions ({rows.length})</h2>
      {!rows.length ? (
        <p className={`${card} p-5 text-sm text-gray-500`}>No commissions yet.</p>
      ) : (
        <div className={`${card} overflow-x-auto`}>
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="border-b border-white/10 text-xs uppercase tracking-wider text-gray-400">
              <tr>
                <th scope="col" className="px-4 py-3">Date</th>
                <th scope="col" className="px-4 py-3">Business</th>
                <th scope="col" className="px-4 py-3 text-right">Paid</th>
                <th scope="col" className="px-4 py-3 text-right">Commission</th>
                <th scope="col" className="px-4 py-3">Status</th>
                <th scope="col" className="px-4 py-3"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {rows.map((c) => (
                <tr key={c.id}>
                  <td className="px-4 py-3 text-gray-300">{shortDate(c.created_at)}</td>
                  <th scope="row" className="px-4 py-3 font-medium">{c.business_name}<span className="block text-xs font-normal text-gray-500">{c.plan} · {percent(c.rate_bps)}</span></th>
                  <td className="px-4 py-3 text-right text-gray-300">{naira(c.payment_amount)}</td>
                  <td className="px-4 py-3 text-right font-semibold">{naira(c.amount)}</td>
                  <td className="px-4 py-3">
                    {commissionText[c.status]}
                    {c.status === 'pending' && <span className="block text-xs text-gray-500">Ready {shortDate(c.available_at)}</span>}
                    {c.note && <span className="block text-xs text-gray-500">{c.note}</span>}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-2">
                      {(c.status === 'pending' || c.status === 'available') && <button className={ghost} disabled={act.isPending} onClick={() => run(c.id, 'hold')}>Hold</button>}
                      {c.status === 'held' && <button className={ghost} disabled={act.isPending} onClick={() => run(c.id, 'release')}>Release</button>}
                      {(c.status === 'pending' || c.status === 'available' || c.status === 'held') && <button className={danger} disabled={act.isPending} onClick={() => run(c.id, 'cancel')}>Cancel</button>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}

function PayoutItem({ p }: { p: Payout }) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
      <div>
        <p className="font-semibold">{naira(p.amount)}{p.affiliate_name ? <span className="font-normal text-gray-400"> · {p.affiliate_name}</span> : null}</p>
        <p className="text-xs text-gray-500">{shortDate(p.created_at)} · {p.account_name}, {p.bank_name} {p.account_number}</p>
        {p.status === 'failed' && p.failure_reason && <p className="text-xs text-red-300">{p.failure_reason}</p>}
      </div>
      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${p.status === 'paid' ? 'bg-emerald-500/15 text-emerald-300' : p.status === 'failed' ? 'bg-red-500/15 text-red-300' : 'bg-blue-500/15 text-blue-300'}`}>
        {p.status === 'paid' ? `Paid ${shortDate(p.paid_at)}` : p.status === 'failed' ? 'Failed · back in balance' : 'Being sent'}
      </span>
    </li>
  )
}

// ─── Payouts and programme settings ───────────────────────────────────────────

type Line = {
  affiliate_id: string
  name: string
  email: string
  code: string
  available: number
  commissions: number
  bank_name: string
  account_number: string
  account_name: string
  bank_ready: boolean
  eligible: boolean
  reason: string
}

export function AdminAffiliatePayoutsPage() {
  const { user } = useAdminAuthStore()
  const qc = useQueryClient()
  const role = user?.role
  const canPay = role === 'super_admin' || role === 'finance'
  const preview = useQuery({
    queryKey: ['admin-affiliate-preview'],
    queryFn: async () => (await api.get<{ data: Line[] | null; settings: Settings }>('/api/admin/affiliates/payouts/preview')).data,
  })
  const history = useQuery({
    queryKey: ['admin-affiliate-payouts'],
    queryFn: async () => (await api.get<{ data: Payout[] | null }>('/api/admin/affiliates/payouts')).data.data ?? [],
  })
  const lines = preview.data?.data ?? []
  const eligible = lines.filter((l) => l.eligible)
  const [picked, setPicked] = useState<Set<string> | null>(null)
  const chosen = picked ?? new Set(eligible.map((l) => l.affiliate_id))
  const total = useMemo(() => eligible.filter((l) => chosen.has(l.affiliate_id)).reduce((s, l) => s + l.available, 0), [eligible, chosen])

  const run = useMutation({
    mutationFn: async () =>
      (await api.post<{ data: { affiliate_id: string; amount: number; ok: boolean; message: string }[] }>('/api/admin/affiliates/payouts/run', {
        affiliate_ids: [...chosen],
      })).data.data,
    onSuccess: (res) => {
      const okN = res.filter((r) => r.ok).length
      const failed = res.filter((r) => !r.ok)
      if (okN) toast.success(`${okN} payout${okN === 1 ? '' : 's'} started. Paystack confirms each one shortly.`)
      failed.forEach((f) => toast.error(`${lines.find((l) => l.affiliate_id === f.affiliate_id)?.name ?? 'Affiliate'}: ${f.message}`))
      setPicked(null)
      qc.invalidateQueries({ queryKey: ['admin-affiliate-preview'] })
      qc.invalidateQueries({ queryKey: ['admin-affiliate-payouts'] })
      qc.invalidateQueries({ queryKey: ['admin-affiliates'] })
    },
    onError: (e) => toast.error(errMsg(e)),
  })

  if (!user) return null
  return (
    <main className="space-y-8 p-4 pb-20 text-white sm:p-6 lg:p-10">
      <Link href="/admin/dashboard/affiliates" className="inline-flex items-center gap-2 text-sm text-gray-400 hover:text-white">
        <ArrowLeft className="size-4" /> All affiliates
      </Link>
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Affiliate payouts</h1>
        <p className="mt-1 text-sm text-gray-400">Pay commissions that have passed the holding period. Paystack sends the money from your Paystack balance.</p>
      </div>

      <section className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-lg font-semibold">Ready to pay</h2>
          {canPay && eligible.length > 0 && (
            <button
              className={primary}
              disabled={run.isPending || chosen.size === 0}
              onClick={() => {
                if (confirm(`Send ${naira(total)} to ${chosen.size} affiliate${chosen.size === 1 ? '' : 's'} now? Make sure your Paystack balance covers it.`)) run.mutate()
              }}
            >
              <Banknote className="size-4" /> {run.isPending ? 'Sending…' : `Pay ${naira(total)} to ${chosen.size}`}
            </button>
          )}
        </div>
        {!canPay && <p className="text-xs text-gray-500">Only finance and super admins can send payouts.</p>}
        <div className={`${card} overflow-hidden`}>
          {preview.isLoading ? (
            <p className="p-8 text-center text-sm text-gray-500">Loading…</p>
          ) : preview.isError ? (
            <p className="p-8 text-center text-sm text-red-300">{errMsg(preview.error)}</p>
          ) : lines.length === 0 ? (
            <p className="p-8 text-center text-sm text-gray-500">Nothing ready to pay right now.</p>
          ) : (
            <ul className="divide-y divide-white/5">
              {lines.map((l) => (
                <li key={l.affiliate_id} className="flex flex-wrap items-center gap-4 px-5 py-4">
                  <input
                    type="checkbox"
                    aria-label={`Pay ${l.name}`}
                    className="size-4 accent-[#3f9af5]"
                    disabled={!l.eligible || !canPay}
                    checked={l.eligible && chosen.has(l.affiliate_id)}
                    onChange={(e) => {
                      const next = new Set(chosen)
                      if (e.target.checked) next.add(l.affiliate_id)
                      else next.delete(l.affiliate_id)
                      setPicked(next)
                    }}
                  />
                  <div className="min-w-0 flex-1">
                    <Link href={`/admin/dashboard/affiliates/${l.affiliate_id}`} className="font-semibold hover:underline">{l.name}</Link>
                    <p className="text-xs text-gray-500">
                      {l.commissions} commission{l.commissions === 1 ? '' : 's'} · {l.bank_ready ? `${l.account_name}, ${l.bank_name} ${l.account_number}` : 'no bank account'}
                    </p>
                    {!l.eligible && <p className="text-xs text-orange-200">{l.reason}</p>}
                  </div>
                  <p className="text-lg font-bold">{naira(l.available)}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {preview.data?.settings && <SettingsForm s={preview.data.settings} canEdit={canPay} />}

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Payout history</h2>
        {history.isLoading ? (
          <p className="text-sm text-gray-500">Loading…</p>
        ) : !history.data?.length ? (
          <p className={`${card} p-5 text-sm text-gray-500`}>No payouts yet.</p>
        ) : (
          <ul className={`${card} divide-y divide-white/5`}>
            {history.data.map((p) => <PayoutItem key={p.id} p={p} />)}
          </ul>
        )}
      </section>
    </main>
  )
}

function SettingsForm({ s, canEdit }: { s: Settings; canEdit: boolean }) {
  const qc = useQueryClient()
  const [f, setF] = useState({
    rate: String(s.commission_rate_bps / 100),
    firstOnly: s.first_payment_only,
    months: String(s.commission_months),
    hold: String(s.hold_days),
    min: String(s.min_payout / 100),
  })
  const save = useMutation({
    mutationFn: async () =>
      api.put('/api/admin/affiliates/settings', {
        commission_rate_bps: Math.round(Number(f.rate) * 100),
        first_payment_only: f.firstOnly,
        commission_months: Number(f.months),
        hold_days: Number(f.hold),
        min_payout: Math.round(Number(f.min) * 100),
      }),
    onSuccess: () => {
      toast.success('Programme settings saved. New commissions use them from now on.')
      qc.invalidateQueries({ queryKey: ['admin-affiliate-preview'] })
    },
    onError: (e) => toast.error(errMsg(e)),
  })
  return (
    <section className={`${card} p-5`}>
      <h2 className="font-semibold">Programme settings</h2>
      <p className="mt-1 text-xs text-gray-500">Changes apply to new commissions. Affiliates with their own terms keep them.</p>
      <form
        className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
        onSubmit={(e) => {
          e.preventDefault()
          save.mutate()
        }}
      >
        <fieldset className="space-y-2 sm:col-span-2 lg:col-span-4" disabled={!canEdit}>
          <legend className="text-xs text-gray-400">Affiliates earn on</legend>
          <div className="flex flex-wrap gap-2">
            {([
              [true, 'The first payment only', 'One commission per business, on its first payment (a month or a year).'],
              [false, 'Every payment for some months', 'A commission on each payment the business makes for the months you set.'],
            ] as const).map(([v, title, line]) => (
              <label key={String(v)} className={`flex max-w-sm flex-1 cursor-pointer gap-2 rounded-xl border p-3 text-sm ${f.firstOnly === v ? 'border-primary bg-primary/10' : 'border-white/10'}`}>
                <input type="radio" name="earn-on" className="mt-1" checked={f.firstOnly === v} onChange={() => setF({ ...f, firstOnly: v })} />
                <span>
                  <span className="block font-semibold text-white">{title}</span>
                  <span className="block text-xs text-gray-400">{line}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        {(
          [
            ['rate', 'Commission (%)'],
            ...(f.firstOnly ? [] : ([['months', 'For how many months']] as const)),
            ['hold', 'Holding period (days)'],
            ['min', 'Minimum payout (₦)'],
          ] as const
        ).map(([k, label]) => (
          <label key={k} className="text-xs text-gray-400">
            {label}
            <input className={`${input} mt-1`} inputMode="decimal" disabled={!canEdit} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} />
          </label>
        ))}
        {canEdit && (
          <div className="sm:col-span-2 lg:col-span-4">
            <button className={primary} disabled={save.isPending}>{save.isPending ? 'Saving…' : 'Save settings'}</button>
          </div>
        )}
      </form>
    </section>
  )
}
