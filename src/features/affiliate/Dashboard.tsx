'use client'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Banknote, Check, Copy, LayoutDashboard, LogOut, MousePointerClick, Settings, Store, Users, Wallet } from 'lucide-react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { toast } from 'sonner'
import {
  AffiliateError,
  banks,
  changePassword,
  commissions,
  logout,
  me,
  naira,
  payouts,
  percent,
  referrals,
  resolveBank,
  saveBank,
  shortDate,
  STATES,
  stats,
  updateProfile,
  type CommissionStatus,
  type Me,
} from '@/lib/api/affiliate'
import { field, FormError, labelCls, PasswordInput, passwordProblem } from './AuthPages'

const card = 'rounded-2xl border border-white/10 bg-white/[0.03]'
const btn = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#1C35EA] px-5 text-sm font-semibold text-white hover:bg-[#162BC4] disabled:opacity-60'
const ghost = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/15 px-4 text-sm font-semibold text-white hover:bg-white/5 disabled:opacity-60'

const NAV = [
  { href: '/affiliate/dashboard', label: 'Overview', icon: LayoutDashboard },
  { href: '/affiliate/dashboard/referrals', label: 'Referrals', icon: Users },
  { href: '/affiliate/dashboard/earnings', label: 'Earnings', icon: Wallet },
  { href: '/affiliate/dashboard/settings', label: 'Settings', icon: Settings },
]

function useMe() {
  return useQuery({ queryKey: ['affiliate-me'], queryFn: me, retry: (n, e) => !(e instanceof AffiliateError && e.status === 401) && n < 2 })
}

export function AffiliateShell({ children }: { children: ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const qc = useQueryClient()
  const account = useMe()

  useEffect(() => {
    if (account.error instanceof AffiliateError && account.error.status === 401) router.replace('/affiliate/login')
  }, [account.error, router])

  async function signOut() {
    await logout().catch(() => {})
    qc.clear()
    router.replace('/affiliate/login')
  }

  if (account.isLoading || (account.error instanceof AffiliateError && account.error.status === 401))
    return <div className="grid min-h-screen place-items-center bg-black text-gray-400" role="status">Loading your account…</div>
  if (account.error || !account.data)
    return (
      <div className="grid min-h-screen place-items-center bg-black px-4 text-center text-white">
        <div>
          <p>We could not load your account.</p>
          <button className={`${btn} mt-4`} onClick={() => account.refetch()}>Try again</button>
        </div>
      </div>
    )

  return (
    <div className="min-h-screen bg-black text-white">
      <header className="sticky top-0 z-30 border-b border-white/10 bg-black/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link href="/affiliate/dashboard" className="flex items-center gap-2.5">
            <span className="grid size-8 place-items-center rounded-lg bg-[#2563EB] font-extrabold">O</span>
            <span className="font-extrabold tracking-tight">OgaOS</span>
            <span className="rounded-md bg-white/10 px-2 py-0.5 text-xs font-semibold text-gray-300">Affiliates</span>
          </Link>
          <div className="flex items-center gap-3">
            <span className="hidden text-sm text-gray-400 sm:inline">{account.data.first_name} {account.data.last_name}</span>
            <button onClick={signOut} className="inline-flex min-h-10 items-center gap-2 rounded-lg px-3 text-sm text-gray-300 hover:bg-white/5 hover:text-white">
              <LogOut className="size-4" /> Sign out
            </button>
          </div>
        </div>
        <nav aria-label="Affiliate" className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-2 sm:px-4">
          {NAV.map((n) => {
            const active = n.href === '/affiliate/dashboard' ? pathname === n.href : pathname.startsWith(n.href)
            return (
              <Link
                key={n.href}
                href={n.href}
                aria-current={active ? 'page' : undefined}
                className={`flex min-h-11 shrink-0 items-center gap-2 border-b-2 px-3 text-sm font-medium ${active ? 'border-[#4F6BFF] text-white' : 'border-transparent text-gray-400 hover:text-white'}`}
              >
                <n.icon className="size-4" /> {n.label}
              </Link>
            )
          })}
        </nav>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">{children}</main>
    </div>
  )
}

function Stat({ label, value, sub, icon: Icon }: { label: string; value: string; sub?: string; icon: typeof Users }) {
  return (
    <div className={`${card} p-5`}>
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">{label}</p>
        <Icon className="size-4 text-[#9BAAFF]" aria-hidden />
      </div>
      <p className="mt-2 truncate text-2xl font-bold">{value}</p>
      {sub && <p className="mt-1 text-xs text-gray-500">{sub}</p>}
    </div>
  )
}

function CopyButton({ text, label }: { text: string; label: string }) {
  const [done, setDone] = useState(false)
  return (
    <button
      type="button"
      className={ghost}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text)
          setDone(true)
          setTimeout(() => setDone(false), 1500)
        } catch {
          toast.error('Could not copy. Select the text and copy it yourself.')
        }
      }}
    >
      {done ? <Check className="size-4" /> : <Copy className="size-4" />} {done ? 'Copied' : label}
    </button>
  )
}

export function OverviewPage() {
  const account = useMe()
  const st = useQuery({ queryKey: ['affiliate-stats'], queryFn: stats })
  const m = account.data
  if (!m) return null
  const message = `I use OgaOS to run my business: sales, stock, debts, staff and more, all in one place. Sign up with my link: ${m.link}`
  const shares = [
    { label: 'WhatsApp', href: `https://wa.me/?text=${encodeURIComponent(message)}` },
    { label: 'X', href: `https://x.com/intent/post?text=${encodeURIComponent(message)}` },
    { label: 'Facebook', href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(m.link)}` },
    { label: 'Telegram', href: `https://t.me/share/url?url=${encodeURIComponent(m.link)}&text=${encodeURIComponent('Run your business with OgaOS')}` },
  ]
  const s = st.data
  const max = Math.max(1, ...(s?.months ?? []).map((x) => x.earned))

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Welcome, {m.first_name}</h1>
        <p className="mt-1 text-sm text-gray-400">
          You earn {percent(m.commission_rate_bps)} of each payment for {m.commission_months} months from every business you refer.
        </p>
      </div>

      {!m.bank_ready && (
        <div className="flex flex-col gap-3 rounded-2xl border border-[#4F6BFF]/40 bg-[#1C35EA]/10 p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-gray-200">Add your bank account so we can pay your commissions.</p>
          <Link href="/affiliate/dashboard/settings#bank" className={btn}>Add bank account</Link>
        </div>
      )}

      <section className={`${card} p-5 sm:p-6`} aria-labelledby="link-title">
        <h2 id="link-title" className="text-lg font-semibold">Your referral link</h2>
        <p className="mt-1 text-sm text-gray-400">
          Share it anywhere. Anyone who signs up within 60 days of opening it counts as your referral. They can also type your code, <strong className="text-white">{m.code}</strong>, when signing up.
        </p>
        <div className="mt-4 flex flex-col gap-3 lg:flex-row lg:items-center">
          <code className="min-w-0 flex-1 truncate rounded-xl border border-white/10 bg-black px-4 py-3 text-sm text-[#9BAAFF]">{m.link}</code>
          <div className="flex flex-wrap gap-2">
            <CopyButton text={m.link} label="Copy link" />
            <CopyButton text={m.code} label="Copy code" />
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {shares.map((x) => (
            <a key={x.label} href={x.href} target="_blank" rel="noopener noreferrer" className={ghost}>
              Share on {x.label}
            </a>
          ))}
          <CopyButton text={message} label="Copy a message" />
        </div>
      </section>

      {st.isLoading && <p role="status" className="text-sm text-gray-400">Loading your numbers…</p>}
      {st.isError && (
        <p role="alert" className="text-sm text-red-300">
          Could not load your numbers. <button className="underline" onClick={() => st.refetch()}>Try again</button>
        </p>
      )}
      {s && (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Stat label="Link visits" value={s.clicks_30d.toLocaleString()} sub={`${s.clicks.toLocaleString()} in total · last 30 days`} icon={MousePointerClick} />
            <Stat label="Sign-ups" value={s.signups.toLocaleString()} sub="Businesses you referred" icon={Users} />
            <Stat label="Paying businesses" value={s.paying.toLocaleString()} sub="Have paid for a plan" icon={Store} />
            <Stat label="Ready to pay out" value={naira(s.balance.available)} sub={`Paid monthly from ${naira(m.min_payout)}`} icon={Banknote} />
          </div>

          <div className="grid gap-4 lg:grid-cols-[1fr_1.4fr]">
            <section className={`${card} p-5`} aria-labelledby="bal-title">
              <h2 id="bal-title" className="font-semibold">Your money</h2>
              <dl className="mt-4 space-y-3 text-sm">
                {[
                  ['Waiting', s.balance.pending, `Held for ${m.hold_days} days after each payment`],
                  ['Ready to pay out', s.balance.available, 'Included in the next monthly payout'],
                  ['Being sent', s.balance.in_payment, 'On its way to your bank'],
                  ['Paid to you', s.balance.paid, 'All time'],
                  ...(s.balance.held ? [['On hold', s.balance.held, 'Being checked by our team'] as const] : []),
                ].map(([label, value, hint]) => (
                  <div key={label as string} className="flex items-start justify-between gap-4 border-b border-white/5 pb-3 last:border-0">
                    <div>
                      <dt className="text-gray-200">{label}</dt>
                      <dd className="text-xs text-gray-500">{hint}</dd>
                    </div>
                    <dd className="font-semibold">{naira(value as number)}</dd>
                  </div>
                ))}
              </dl>
            </section>
            <section className={`${card} p-5`} aria-labelledby="months-title">
              <h2 id="months-title" className="font-semibold">Earned in the last 6 months</h2>
              <ul className="mt-6 flex h-44 items-end gap-3">
                {s.months.map((x) => {
                  const label = new Intl.DateTimeFormat('en-NG', { month: 'short' }).format(new Date(`${x.month}-01T12:00:00`))
                  return (
                    <li key={x.month} className="flex h-full flex-1 flex-col items-center justify-end gap-2" title={`${label}: ${naira(x.earned)} earned, ${x.signups} sign-ups, ${x.clicks} visits`}>
                      <span className="text-[11px] text-gray-400">{x.earned ? naira(x.earned) : ''}</span>
                      <span className="w-full max-w-10 rounded-t-md bg-[#2563EB]" style={{ height: `${Math.max(2, (x.earned / max) * 100)}%`, opacity: x.earned ? 1 : 0.25 }} />
                      <span className="text-xs text-gray-400">{label}</span>
                    </li>
                  )
                })}
              </ul>
            </section>
          </div>
        </>
      )}
    </div>
  )
}

const planStatus: Record<string, string> = {
  active: 'Active', grace_period: 'Grace days', expired: 'Expired', cancelled: 'Cancelled', trialing: 'Trial',
}

export function ReferralsPage() {
  const q = useQuery({ queryKey: ['affiliate-referrals'], queryFn: referrals })
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Referrals</h1>
        <p className="mt-1 text-sm text-gray-400">Businesses that signed up with your link or code.</p>
      </div>
      {q.isLoading && <p role="status" className="text-sm text-gray-400">Loading…</p>}
      {q.isError && <p role="alert" className="text-sm text-red-300">Could not load referrals. <button className="underline" onClick={() => q.refetch()}>Try again</button></p>}
      {q.data && q.data.length === 0 && (
        <div className={`${card} p-10 text-center`}>
          <Users className="mx-auto size-8 text-gray-600" />
          <p className="mt-3 font-medium">No referrals yet</p>
          <p className="mt-1 text-sm text-gray-400">Share your link from the Overview page to get started.</p>
        </div>
      )}
      {!!q.data?.length && (
        <div className={`${card} overflow-x-auto`}>
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-white/10 text-xs uppercase tracking-wider text-gray-400">
              <tr>
                <th scope="col" className="px-4 py-3 font-semibold">Business</th>
                <th scope="col" className="px-4 py-3 font-semibold">Joined</th>
                <th scope="col" className="px-4 py-3 font-semibold">Package</th>
                <th scope="col" className="px-4 py-3 font-semibold">Last payment</th>
                <th scope="col" className="px-4 py-3 text-right font-semibold">You earned</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {q.data.map((r) => (
                <tr key={r.business_id}>
                  <th scope="row" className="px-4 py-3 font-medium">{r.name}</th>
                  <td className="px-4 py-3 text-gray-300">{shortDate(r.joined_at)}</td>
                  <td className="px-4 py-3 text-gray-300">
                    {r.plan}
                    {r.plan_status && r.plan.toLowerCase() !== 'free' ? <span className="text-gray-500"> · {planStatus[r.plan_status] ?? r.plan_status}</span> : null}
                  </td>
                  <td className="px-4 py-3 text-gray-300">{shortDate(r.last_paid_at)}</td>
                  <td className="px-4 py-3 text-right font-semibold">{naira(r.earned)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

const commissionLabel: Record<CommissionStatus, { text: string; cls: string }> = {
  pending: { text: 'Waiting', cls: 'bg-white/10 text-gray-300' },
  available: { text: 'Ready', cls: 'bg-[#1C35EA]/25 text-[#BFC9FF]' },
  in_payment: { text: 'Being sent', cls: 'bg-[#1C35EA]/25 text-[#BFC9FF]' },
  paid: { text: 'Paid', cls: 'bg-emerald-500/15 text-emerald-300' },
  held: { text: 'On hold', cls: 'bg-orange-500/15 text-orange-200' },
  cancelled: { text: 'Cancelled', cls: 'bg-red-500/15 text-red-300' },
}

export function EarningsPage() {
  const account = useMe()
  const cs = useQuery({ queryKey: ['affiliate-commissions'], queryFn: commissions })
  const ps = useQuery({ queryKey: ['affiliate-payouts'], queryFn: payouts })
  const m = account.data
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Earnings</h1>
        {m && (
          <p className="mt-1 text-sm text-gray-400">
            Each commission waits {m.hold_days} days, then joins the next monthly payout once your ready balance reaches {naira(m.min_payout)}.
          </p>
        )}
      </div>

      <section aria-labelledby="c-title" className="space-y-3">
        <h2 id="c-title" className="text-lg font-semibold">Commissions</h2>
        {cs.isLoading && <p role="status" className="text-sm text-gray-400">Loading…</p>}
        {cs.isError && <p role="alert" className="text-sm text-red-300">Could not load commissions. <button className="underline" onClick={() => cs.refetch()}>Try again</button></p>}
        {cs.data?.length === 0 && <p className={`${card} p-6 text-sm text-gray-400`}>No commissions yet. You earn one each time a business you referred pays for a plan.</p>}
        {!!cs.data?.length && (
          <div className={`${card} overflow-x-auto`}>
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="border-b border-white/10 text-xs uppercase tracking-wider text-gray-400">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">Date</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Business</th>
                  <th scope="col" className="px-4 py-3 text-right font-semibold">They paid</th>
                  <th scope="col" className="px-4 py-3 text-right font-semibold">You earn</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {cs.data.map((c) => (
                  <tr key={c.id}>
                    <td className="px-4 py-3 text-gray-300">{shortDate(c.created_at)}</td>
                    <th scope="row" className="px-4 py-3 font-medium">
                      {c.business_name}
                      <span className="block text-xs font-normal text-gray-500">{c.plan} · {percent(c.rate_bps)}</span>
                    </th>
                    <td className="px-4 py-3 text-right text-gray-300">{naira(c.payment_amount)}</td>
                    <td className="px-4 py-3 text-right font-semibold">{naira(c.amount)}</td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${commissionLabel[c.status].cls}`}>{commissionLabel[c.status].text}</span>
                      {c.status === 'pending' && <span className="block pt-1 text-xs text-gray-500">Ready {shortDate(c.available_at)}</span>}
                      {(c.status === 'held' || c.status === 'cancelled') && c.note && <span className="block pt-1 text-xs text-gray-500">{c.note}</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section aria-labelledby="p-title" className="space-y-3">
        <h2 id="p-title" className="text-lg font-semibold">Payouts</h2>
        {ps.isLoading && <p role="status" className="text-sm text-gray-400">Loading…</p>}
        {ps.isError && <p role="alert" className="text-sm text-red-300">Could not load payouts. <button className="underline" onClick={() => ps.refetch()}>Try again</button></p>}
        {ps.data?.length === 0 && <p className={`${card} p-6 text-sm text-gray-400`}>No payouts yet.</p>}
        {!!ps.data?.length && (
          <ul className={`${card} divide-y divide-white/5`}>
            {ps.data.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-4">
                <div>
                  <p className="font-semibold">{naira(p.amount)}</p>
                  <p className="text-xs text-gray-500">{shortDate(p.created_at)} · {p.bank_name} {p.account_number}</p>
                </div>
                <span
                  className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                    p.status === 'paid' ? 'bg-emerald-500/15 text-emerald-300' : p.status === 'failed' ? 'bg-red-500/15 text-red-300' : 'bg-[#1C35EA]/25 text-[#BFC9FF]'
                  }`}
                >
                  {p.status === 'paid' ? `Paid ${shortDate(p.paid_at)}` : p.status === 'failed' ? 'Did not go through; money returned to your balance' : 'Being sent'}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

export function SettingsPage() {
  const account = useMe()
  if (!account.data) return null
  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
      <ProfileForm m={account.data} />
      <BankForm m={account.data} />
      <PasswordForm />
    </div>
  )
}

function ProfileForm({ m }: { m: Me }) {
  const qc = useQueryClient()
  const [f, setF] = useState({ phone: m.phone, state: m.state, city: m.city, address: m.address, social_links: m.social_links })
  const [error, setError] = useState('')
  const save = useMutation({
    mutationFn: () => updateProfile(f),
    onSuccess: () => {
      toast.success('Details saved.')
      qc.invalidateQueries({ queryKey: ['affiliate-me'] })
    },
    onError: (e) => setError(e instanceof Error ? e.message : 'Could not save.'),
  })
  const set = (k: keyof typeof f, v: string) => {
    setF((x) => ({ ...x, [k]: v }))
    setError('')
  }
  return (
    <section className={`${card} p-5 sm:p-6`} aria-labelledby="profile-title">
      <h2 id="profile-title" className="text-lg font-semibold">Your details</h2>
      <p className="mt-1 text-sm text-gray-400">
        {m.first_name} {m.last_name} · {m.email}. To change your name or email, write to support@ogaos.com.
      </p>
      <form
        className="mt-5 grid gap-4 sm:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault()
          save.mutate()
        }}
      >
        <label className="block">
          <span className={labelCls}>Phone number</span>
          <input className={field} type="tel" value={f.phone} onChange={(e) => set('phone', e.target.value)} />
        </label>
        <label className="block">
          <span className={labelCls}>State</span>
          <select className={field} value={f.state} onChange={(e) => set('state', e.target.value)}>
            <option value="" className="bg-black">Choose</option>
            {STATES.map((s) => <option key={s} value={s} className="bg-black">{s}</option>)}
          </select>
        </label>
        <label className="block">
          <span className={labelCls}>City or town</span>
          <input className={field} value={f.city} onChange={(e) => set('city', e.target.value)} />
        </label>
        <label className="block">
          <span className={labelCls}>Address</span>
          <input className={field} value={f.address} onChange={(e) => set('address', e.target.value)} />
        </label>
        <label className="block sm:col-span-2">
          <span className={labelCls}>Social media or website links</span>
          <input className={field} value={f.social_links} onChange={(e) => set('social_links', e.target.value)} />
        </label>
        <div className="sm:col-span-2">
          <FormError message={error} />
          <button type="submit" disabled={save.isPending} className={`${btn} mt-2`}>{save.isPending ? 'Saving…' : 'Save details'}</button>
        </div>
      </form>
    </section>
  )
}

function BankForm({ m }: { m: Me }) {
  const qc = useQueryClient()
  const list = useQuery({ queryKey: ['affiliate-banks'], queryFn: banks, staleTime: 3_600_000 })
  const [bank, setBank] = useState('')
  const [account, setAccount] = useState('')
  const [name, setName] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [checking, setChecking] = useState(false)
  const sorted = useMemo(() => [...(list.data ?? [])].sort((a, b) => a.name.localeCompare(b.name)), [list.data])

  useEffect(() => {
    setName('')
    if (!bank || !/^\d{10}$/.test(account)) return
    let live = true
    setChecking(true)
    setError('')
    resolveBank(bank, account)
      .then((r) => live && setName(r.account_name))
      .catch((e) => live && setError(e instanceof Error ? e.message : 'Could not check this account.'))
      .finally(() => live && setChecking(false))
    return () => {
      live = false
    }
  }, [bank, account])

  const save = useMutation({
    mutationFn: () => saveBank(bank, account, password),
    onSuccess: () => {
      toast.success('Bank account saved.')
      setBank('')
      setAccount('')
      setPassword('')
      qc.invalidateQueries({ queryKey: ['affiliate-me'] })
    },
    onError: (e) => setError(e instanceof Error ? e.message : 'Could not save.'),
  })

  return (
    <section id="bank" className={`${card} scroll-mt-32 p-5 sm:p-6`} aria-labelledby="bank-title">
      <h2 id="bank-title" className="text-lg font-semibold">Payout bank account</h2>
      {m.bank_ready ? (
        <p className="mt-2 text-sm text-gray-300">
          Payouts go to <strong className="text-white">{m.account_name}</strong>, {m.bank_name} {m.account_number}.
        </p>
      ) : (
        <p className="mt-2 text-sm text-gray-300">Add the Nigerian bank account your commissions should be paid into.</p>
      )}
      <form
        className="mt-5 grid gap-4 sm:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault()
          if (!name) return setError('Choose your bank and enter a 10-digit account number first.')
          if (!password) return setError('Enter your password to confirm.')
          save.mutate()
        }}
      >
        <label className="block">
          <span className={labelCls}>Bank</span>
          <select className={field} value={bank} onChange={(e) => setBank(e.target.value)} disabled={list.isLoading}>
            <option value="" className="bg-black">{list.isLoading ? 'Loading banks…' : 'Choose your bank'}</option>
            {sorted.map((b) => <option key={b.code} value={b.code} className="bg-black">{b.name}</option>)}
          </select>
        </label>
        <label className="block">
          <span className={labelCls}>Account number</span>
          <input className={field} inputMode="numeric" maxLength={10} value={account} onChange={(e) => setAccount(e.target.value.replace(/\D/g, ''))} />
        </label>
        <div className="sm:col-span-2" aria-live="polite">
          {checking && <p className="text-sm text-gray-400">Checking the account…</p>}
          {name && (
            <p className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
              Account name: <strong>{name}</strong>. Check this is you before saving.
            </p>
          )}
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="bank-password" className={labelCls}>Your password, to confirm</label>
          <PasswordInput id="bank-password" value={password} onChange={setPassword} autoComplete="current-password" />
        </div>
        <div className="sm:col-span-2">
          <FormError message={error} />
          <button type="submit" disabled={save.isPending || !name} className={`${btn} mt-2`}>
            {save.isPending ? 'Saving…' : m.bank_ready ? 'Change bank account' : 'Save bank account'}
          </button>
          <p className="mt-2 text-xs text-gray-500">We email you whenever the payout account changes.</p>
        </div>
      </form>
    </section>
  )
}

function PasswordForm() {
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const save = useMutation({
    mutationFn: () => changePassword(current, next),
    onSuccess: () => {
      toast.success('Password changed. Other devices have been signed out.')
      setCurrent('')
      setNext('')
      setConfirm('')
    },
    onError: (e) => setError(e instanceof Error ? e.message : 'Could not change password.'),
  })
  return (
    <section className={`${card} p-5 sm:p-6`} aria-labelledby="pw-title">
      <h2 id="pw-title" className="text-lg font-semibold">Password</h2>
      <form
        className="mt-5 grid gap-4 sm:grid-cols-3"
        onSubmit={(e) => {
          e.preventDefault()
          const p = passwordProblem(next, confirm)
          if (p) return setError(p)
          save.mutate()
        }}
      >
        <div>
          <label htmlFor="pw-current" className={labelCls}>Current password</label>
          <PasswordInput id="pw-current" value={current} onChange={(v) => { setCurrent(v); setError('') }} autoComplete="current-password" />
        </div>
        <div>
          <label htmlFor="pw-new" className={labelCls}>New password</label>
          <PasswordInput id="pw-new" value={next} onChange={(v) => { setNext(v); setError('') }} autoComplete="new-password" />
        </div>
        <div>
          <label htmlFor="pw-confirm" className={labelCls}>New password again</label>
          <PasswordInput id="pw-confirm" value={confirm} onChange={(v) => { setConfirm(v); setError('') }} autoComplete="new-password" />
        </div>
        <div className="sm:col-span-3">
          <FormError message={error} />
          <button type="submit" disabled={save.isPending} className={`${btn} mt-2`}>{save.isPending ? 'Saving…' : 'Change password'}</button>
        </div>
      </form>
    </section>
  )
}
