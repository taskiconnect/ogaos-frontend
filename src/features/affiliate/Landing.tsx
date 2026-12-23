'use client'
import { useQuery } from '@tanstack/react-query'
import { CheckCircle2, Link2, Share2, Wallet } from 'lucide-react'
import Link from 'next/link'
import { useMemo, useState } from 'react'
import {
  apply,
  AUDIENCES,
  CHANNELS,
  DEFAULT_PROGRAMME,
  naira,
  percent,
  programme,
  STATES,
  earnsLine,
  type ApplyInput,
} from '@/lib/api/affiliate'
import { usePublicPlans } from '@/lib/hooks/useEntitlements'

const field =
  'w-full rounded-xl border border-white/15 bg-white/[0.04] px-4 py-3 text-base text-white placeholder:text-gray-500 focus:border-[#4F6BFF] focus:outline-none focus:ring-2 focus:ring-[#4F6BFF]/30'
const labelCls = 'mb-1.5 block text-sm font-medium text-gray-200'

export function AffiliateLanding() {
  const terms = useQuery({ queryKey: ['affiliate-programme'], queryFn: programme, staleTime: 3_600_000 })
  const p = terms.data ?? DEFAULT_PROGRAMME
  const { data: plans } = usePublicPlans()
  const paid = (plans ?? []).filter((x) => x.purchasable && x.monthly_price > 0)
  const [planCode, setPlanCode] = useState('pro')
  const [count, setCount] = useState(10)
  const plan = paid.find((x) => x.code === planCode) ?? paid[0]
  const monthly = plan ? Math.floor((plan.monthly_price * p.commission_rate_bps) / 10000) : 0

  const steps = [
    { icon: CheckCircle2, title: 'Apply', text: 'Fill in the short form below. Our team reviews every application, usually within 3 working days.' },
    { icon: Link2, title: 'Get your link', text: 'Once approved, you set your password and get your own code and link to share.' },
    { icon: Share2, title: 'Share OgaOS', text: 'Tell business owners about OgaOS on WhatsApp, social media, in markets or in your community.' },
    {
      icon: Wallet,
      title: 'Get paid',
      text: p.first_payment_only
        ? `Earn ${percent(p.commission_rate_bps)} of their first payment, monthly or yearly, paid to your bank.`
        : `Earn ${percent(p.commission_rate_bps)} of every payment they make for ${p.commission_months} months, paid to your bank every month.`,
    },
  ]

  return (
    <div className="space-y-16">
      <section aria-labelledby="how-title">
        <h2 id="how-title" className="mb-6 text-2xl font-semibold">How it works</h2>
        <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((s, i) => (
            <li key={s.title} className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
              <div className="mb-4 flex items-center gap-3">
                <span className="grid size-10 place-items-center rounded-xl bg-[#1C35EA]/20 text-[#9BAAFF]">
                  <s.icon className="size-5" aria-hidden />
                </span>
                <span className="text-sm font-semibold text-gray-400">Step {i + 1}</span>
              </div>
              <h3 className="text-lg font-semibold">{s.title}</h3>
              <p className="mt-2 text-sm leading-6 text-gray-300">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="earn-title" className="rounded-3xl border border-white/10 bg-gradient-to-br from-[#0E1A3A] to-black p-6 sm:p-8">
        <h2 id="earn-title" className="text-2xl font-semibold">What you could earn</h2>
        <p className="mt-2 text-gray-300">
          You earn {earnsLine(p)}.
        </p>
        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_auto] lg:items-end">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className={labelCls}>Businesses you refer</span>
              <input
                type="range"
                min={1}
                max={100}
                value={count}
                onChange={(e) => setCount(Number(e.target.value))}
                className="w-full accent-[#4F6BFF]"
              />
              <span className="mt-1 block text-sm text-gray-400">{count} businesses</span>
            </label>
            <label className="block">
              <span className={labelCls}>Package they choose</span>
              <select className={field} value={plan?.code ?? ''} onChange={(e) => setPlanCode(e.target.value)}>
                {paid.map((x) => (
                  <option key={x.code} value={x.code} className="bg-black">
                    {x.name} · {naira(x.monthly_price)} a month
                  </option>
                ))}
              </select>
            </label>
          </div>
          <dl className="grid grid-cols-2 gap-4 rounded-2xl bg-white/[0.04] p-5 text-center sm:min-w-[22rem]">
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wider text-gray-400">{p.first_payment_only ? 'If they pay monthly' : 'Each month'}</dt>
              <dd className="mt-1 text-2xl font-bold text-white">{naira(monthly * count)}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                {p.first_payment_only ? 'If they pay for a year' : `Over ${p.commission_months} months`}
              </dt>
              <dd className="mt-1 text-2xl font-bold text-[#9BAAFF]">{naira(monthly * count * (p.first_payment_only ? 12 : p.commission_months))}</dd>
            </div>
          </dl>
        </div>
        <p className="mt-4 text-xs text-gray-500">
          {p.first_payment_only
            ? 'An example only. You earn once per business, on its first payment, so a business that starts with a year earns you 12 times more. Your actual earnings depend on what each business pays.'
            : 'An example only, if every business keeps paying monthly. Your actual earnings depend on what each business pays.'}
        </p>
      </section>

      <section aria-labelledby="terms-title">
        <h2 id="terms-title" className="mb-4 text-2xl font-semibold">Programme terms</h2>
        <ul className="list-disc space-y-2 pl-5 leading-7 text-gray-300">
          <li>A business counts as your referral when it signs up within {60} days of opening your link, or types your code when signing up.</li>
          <li>
            {p.first_payment_only
              ? `You earn ${percent(p.commission_rate_bps)} of the first Growth, Pro or Premium payment the business makes, once per business. If that first payment covers a whole year, you earn on the whole year. Renewals and later payments do not earn commission.`
              : `You earn ${percent(p.commission_rate_bps)} of each Growth, Pro or Premium payment the business makes in its first ${p.commission_months} months.`}{' '}
            Free plans and event ticket sales do not earn commission.
          </li>
          <li>Each commission is held for {p.hold_days} days, to allow for refunds and failed payments, then becomes ready to pay.</li>
          <li>We pay once a month to your Nigerian bank account when your balance is at least {naira(p.min_payout)}. Anything below that rolls over to the next month.</li>
          <li>You cannot earn from your own business, or from businesses that share your email, phone or bank account. Fake sign-ups, spam and misleading claims lead to removal from the programme and loss of unpaid commission.</li>
          <li>Describe OgaOS honestly. Do not promise features, discounts or results that OgaOS does not offer.</li>
          <li>OgaOS may change these terms with notice. Commission you have already earned is never reduced.</li>
        </ul>
      </section>

      <section aria-labelledby="apply-title" id="apply" className="scroll-mt-28">
        <h2 id="apply-title" className="text-2xl font-semibold">Apply to join</h2>
        <p className="mt-2 text-gray-300">
          Already approved?{' '}
          <Link href="/affiliate/login" className="text-[#9BAAFF] underline underline-offset-4">
            Sign in to your affiliate account
          </Link>
          .
        </p>
        <ApplyForm />
      </section>
    </div>
  )
}

function ApplyForm() {
  const empty: ApplyInput = {
    first_name: '', last_name: '', email: '', phone: '', state: '', city: '',
    channels: [], audience: '', social_links: '', motivation: '', agree: false,
  }
  const [form, setForm] = useState<ApplyInput>(empty)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState('')
  const set = <K extends keyof ApplyInput>(k: K, v: ApplyInput[K]) => {
    setForm((f) => ({ ...f, [k]: v }))
    setError('')
  }
  const problem = useMemo(() => {
    if (form.first_name.trim().length < 2 || form.last_name.trim().length < 2) return 'Enter your first and last name.'
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email.trim())) return 'Enter a valid email address.'
    if (form.phone.replace(/\D/g, '').length < 10) return 'Enter a valid phone number.'
    if (!form.state) return 'Choose your state.'
    if (!form.channels.length) return 'Choose at least one way you will share OgaOS.'
    if (form.motivation.trim().length < 20) return 'Tell us a little more about how you will promote OgaOS (at least 20 characters).'
    if (!form.agree) return 'Please accept the programme terms.'
    return ''
  }, [form])

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (problem) {
      setError(problem)
      return
    }
    setBusy(true)
    try {
      const res = await apply({ ...form, email: form.email.trim() })
      setDone(res.message)
      setForm(empty)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  if (done)
    return (
      <div role="status" className="mt-6 rounded-2xl border border-[#4F6BFF]/40 bg-[#1C35EA]/10 p-6">
        <h3 className="text-lg font-semibold">Application received</h3>
        <p className="mt-2 text-gray-300">{done}</p>
      </div>
    )

  return (
    <form onSubmit={submit} noValidate className="mt-6 space-y-5 rounded-3xl border border-white/10 bg-white/[0.02] p-5 sm:p-8">
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block">
          <span className={labelCls}>First name</span>
          <input className={field} autoComplete="given-name" value={form.first_name} onChange={(e) => set('first_name', e.target.value)} />
        </label>
        <label className="block">
          <span className={labelCls}>Last name</span>
          <input className={field} autoComplete="family-name" value={form.last_name} onChange={(e) => set('last_name', e.target.value)} />
        </label>
        <label className="block">
          <span className={labelCls}>Email</span>
          <input className={field} type="email" autoComplete="email" value={form.email} onChange={(e) => set('email', e.target.value)} />
        </label>
        <label className="block">
          <span className={labelCls}>Phone number</span>
          <input className={field} type="tel" autoComplete="tel" placeholder="08031234567" value={form.phone} onChange={(e) => set('phone', e.target.value)} />
        </label>
        <label className="block">
          <span className={labelCls}>State</span>
          <select className={field} value={form.state} onChange={(e) => set('state', e.target.value)}>
            <option value="" className="bg-black">Choose your state</option>
            {STATES.map((s) => (
              <option key={s} value={s} className="bg-black">{s}</option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className={labelCls}>City or town</span>
          <input className={field} autoComplete="address-level2" value={form.city} onChange={(e) => set('city', e.target.value)} />
        </label>
      </div>

      <fieldset>
        <legend className={labelCls}>How will you share OgaOS? Choose all that apply.</legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {CHANNELS.map((c) => {
            const on = form.channels.includes(c.value)
            return (
              <label key={c.value} className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border px-4 py-2 text-sm ${on ? 'border-[#4F6BFF] bg-[#1C35EA]/15' : 'border-white/10 bg-white/[0.03]'}`}>
                <input
                  type="checkbox"
                  className="size-4 accent-[#4F6BFF]"
                  checked={on}
                  onChange={() => set('channels', on ? form.channels.filter((x) => x !== c.value) : [...form.channels, c.value])}
                />
                {c.label}
              </label>
            )
          })}
        </div>
      </fieldset>

      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block">
          <span className={labelCls}>Roughly how many people can you reach?</span>
          <select className={field} value={form.audience} onChange={(e) => set('audience', e.target.value)}>
            <option value="" className="bg-black">Choose one (optional)</option>
            {AUDIENCES.map((a) => (
              <option key={a.value} value={a.value} className="bg-black">{a.label}</option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className={labelCls}>Social media or website links (optional)</span>
          <input className={field} placeholder="instagram.com/yourname" value={form.social_links} onChange={(e) => set('social_links', e.target.value)} />
        </label>
      </div>

      <label className="block">
        <span className={labelCls}>How will you promote OgaOS?</span>
        <textarea
          className={`${field} min-h-28`}
          maxLength={1000}
          placeholder="For example: I run a WhatsApp group for traders in Balogun Market and train small business owners."
          value={form.motivation}
          onChange={(e) => set('motivation', e.target.value)}
        />
        <span className="mt-1 block text-right text-xs text-gray-500">{form.motivation.length}/1000</span>
      </label>

      <label className="flex items-start gap-3 text-sm text-gray-300">
        <input type="checkbox" className="mt-1 size-4 accent-[#4F6BFF]" checked={form.agree} onChange={(e) => set('agree', e.target.checked)} />
        <span>I have read the programme terms above and agree to them.</span>
      </label>

      {error && (
        <p role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={busy}
        className="inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-[#1C35EA] px-6 font-semibold text-white hover:bg-[#162BC4] disabled:opacity-60 sm:w-auto"
      >
        {busy ? 'Sending…' : 'Send my application'}
      </button>
    </form>
  )
}
