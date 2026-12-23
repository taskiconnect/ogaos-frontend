'use client'
import { Eye, EyeOff } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState, type ReactNode } from 'react'
import { forgot, inviteInfo, login, setup, STATES, type InviteInfo } from '@/lib/api/affiliate'

export const field =
  'w-full rounded-xl border border-white/15 bg-white/[0.04] px-4 py-3 text-base text-white placeholder:text-gray-500 focus:border-[#4F6BFF] focus:outline-none focus:ring-2 focus:ring-[#4F6BFF]/30'
export const labelCls = 'mb-1.5 block text-sm font-medium text-gray-200'
export const primaryBtn =
  'inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-[#1C35EA] px-6 font-semibold text-white hover:bg-[#162BC4] disabled:opacity-60'

export function AuthShell({ title, subtitle, children }: { title: string; subtitle?: ReactNode; children: ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-black px-4 py-12 text-white">
      <div className="w-full max-w-md">
        <Link href="/" className="mb-8 flex items-center justify-center gap-2.5" aria-label="OgaOS home">
          <span className="grid size-9 place-items-center rounded-lg bg-[#2563EB] text-lg font-extrabold">O</span>
          <span className="text-xl font-extrabold tracking-tight">OgaOS</span>
          <span className="ml-1 rounded-md bg-white/10 px-2 py-0.5 text-xs font-semibold text-gray-300">Affiliates</span>
        </Link>
        <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-6 sm:p-8">
          <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
          {subtitle && <div className="mt-2 text-sm leading-6 text-gray-400">{subtitle}</div>}
          <div className="mt-6">{children}</div>
        </div>
      </div>
    </main>
  )
}

export function PasswordInput({ id, value, onChange, autoComplete }: { id: string; value: string; onChange: (v: string) => void; autoComplete: string }) {
  const [show, setShow] = useState(false)
  return (
    <div className="relative">
      <input id={id} className={`${field} pr-12`} type={show ? 'text' : 'password'} autoComplete={autoComplete} value={value} onChange={(e) => onChange(e.target.value)} />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        className="absolute right-2 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-lg text-gray-400 hover:text-white"
        aria-label={show ? 'Hide password' : 'Show password'}
      >
        {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </div>
  )
}

export function FormError({ message }: { message: string }) {
  if (!message) return null
  return (
    <p role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
      {message}
    </p>
  )
}

export function passwordProblem(p: string, confirm: string) {
  if (p.length < 8) return 'Use at least 8 characters.'
  if (!/[A-Za-z]/.test(p) || !/[0-9]/.test(p)) return 'Use both letters and numbers.'
  if (p !== confirm) return 'The two passwords do not match.'
  return ''
}

export function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!email.trim() || !password) {
      setError('Enter your email and password.')
      return
    }
    setBusy(true)
    setError('')
    try {
      await login(email.trim(), password)
      router.replace('/affiliate/dashboard')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not sign in.')
      setBusy(false)
    }
  }

  return (
    <AuthShell
      title="Affiliate sign in"
      subtitle={
        <>
          Affiliate accounts are opened by OgaOS after your application is approved.{' '}
          <Link href="/affiliates#apply" className="text-[#9BAAFF] underline underline-offset-4">Apply to join</Link>.
        </>
      }
    >
      <form onSubmit={submit} noValidate className="space-y-4">
        <label className="block">
          <span className={labelCls}>Email</span>
          <input className={field} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <div>
          <div className="flex items-center justify-between">
            <label htmlFor="password" className={labelCls}>Password</label>
            <Link href="/affiliate/forgot" className="mb-1.5 text-sm text-[#9BAAFF] hover:underline">Forgot password?</Link>
          </div>
          <PasswordInput id="password" value={password} onChange={setPassword} autoComplete="current-password" />
        </div>
        <FormError message={error} />
        <button type="submit" disabled={busy} className={primaryBtn}>{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
    </AuthShell>
  )
}

export function ForgotPage() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [sent, setSent] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      setSent((await forgot(email.trim())).message)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthShell title="Reset your password" subtitle="Enter the email you applied with. We will send you a link to choose a new password.">
      {sent ? (
        <div role="status" className="space-y-4">
          <p className="rounded-xl border border-[#4F6BFF]/40 bg-[#1C35EA]/10 px-4 py-3 text-sm text-gray-200">{sent}</p>
          <Link href="/affiliate/login" className="block text-center text-sm text-[#9BAAFF] hover:underline">Back to sign in</Link>
        </div>
      ) : (
        <form onSubmit={submit} noValidate className="space-y-4">
          <label className="block">
            <span className={labelCls}>Email</span>
            <input className={field} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <FormError message={error} />
          <button type="submit" disabled={busy} className={primaryBtn}>{busy ? 'Sending…' : 'Send reset link'}</button>
          <Link href="/affiliate/login" className="block text-center text-sm text-gray-400 hover:text-white">Back to sign in</Link>
        </form>
      )}
    </AuthShell>
  )
}

export function SetupPage() {
  const router = useRouter()
  const [token, setToken] = useState('')
  const [info, setInfo] = useState<InviteInfo | null>(null)
  const [loadError, setLoadError] = useState('')
  const [form, setForm] = useState({ phone: '', state: '', city: '', address: '', password: '', confirm: '', agree: false })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get('token') ?? ''
    setToken(t)
    if (!t) {
      setLoadError('This link is missing its code. Open the link from your email again.')
      return
    }
    // Keep the token out of the address bar and browser history.
    window.history.replaceState(null, '', '/affiliate/setup')
    inviteInfo(t)
      .then((i) => {
        setInfo(i)
        setForm((f) => ({ ...f, phone: i.phone, state: i.state, city: i.city, address: i.address }))
      })
      .catch((e) => setLoadError(e instanceof Error ? e.message : 'This link is not valid.'))
  }, [])

  const set = (k: keyof typeof form, v: string | boolean) => {
    setForm((f) => ({ ...f, [k]: v }))
    setError('')
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    const pw = passwordProblem(form.password, form.confirm)
    if (pw) return setError(pw)
    if (info?.first_setup) {
      if (form.phone.replace(/\D/g, '').length < 10) return setError('Enter a valid phone number.')
      if (!form.state || !form.city.trim()) return setError('Enter your state and city.')
      if (form.address.trim().length < 5) return setError('Enter your address.')
      if (!form.agree) return setError('Please accept the affiliate terms.')
    }
    setBusy(true)
    try {
      await setup(
        info?.first_setup
          ? { token, password: form.password, phone: form.phone, state: form.state, city: form.city, address: form.address, agree: form.agree }
          : { token, password: form.password },
      )
      router.replace('/affiliate/dashboard')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save. Please try again.')
      setBusy(false)
    }
  }

  if (loadError)
    return (
      <AuthShell title="This link cannot be used">
        <p className="text-sm leading-6 text-gray-300">{loadError}</p>
        <div className="mt-6 space-y-3">
          <Link href="/affiliate/forgot" className={primaryBtn}>Get a new link</Link>
          <Link href="/affiliate/login" className="block text-center text-sm text-gray-400 hover:text-white">Back to sign in</Link>
        </div>
      </AuthShell>
    )
  if (!info)
    return (
      <AuthShell title="Checking your link…">
        <p role="status" className="text-sm text-gray-400">One moment.</p>
      </AuthShell>
    )

  return (
    <AuthShell
      title={info.first_setup ? `Welcome, ${info.first_name}` : 'Choose a new password'}
      subtitle={info.first_setup ? `Finish setting up your affiliate account for ${info.email}.` : `For ${info.email}.`}
    >
      <form onSubmit={submit} noValidate className="space-y-4">
        {info.first_setup && (
          <>
            <label className="block">
              <span className={labelCls}>Phone number</span>
              <input className={field} type="tel" autoComplete="tel" value={form.phone} onChange={(e) => set('phone', e.target.value)} />
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className={labelCls}>State</span>
                <select className={field} value={form.state} onChange={(e) => set('state', e.target.value)}>
                  <option value="" className="bg-black">Choose</option>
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
            <label className="block">
              <span className={labelCls}>Address</span>
              <input className={field} autoComplete="street-address" value={form.address} onChange={(e) => set('address', e.target.value)} />
            </label>
          </>
        )}
        <div>
          <label htmlFor="new-password" className={labelCls}>Password</label>
          <PasswordInput id="new-password" value={form.password} onChange={(v) => set('password', v)} autoComplete="new-password" />
          <p className="mt-1 text-xs text-gray-500">At least 8 characters, with letters and numbers.</p>
        </div>
        <div>
          <label htmlFor="confirm-password" className={labelCls}>Type the password again</label>
          <PasswordInput id="confirm-password" value={form.confirm} onChange={(v) => set('confirm', v)} autoComplete="new-password" />
        </div>
        {info.first_setup && (
          <label className="flex items-start gap-3 text-sm text-gray-300">
            <input type="checkbox" className="mt-1 size-4 accent-[#4F6BFF]" checked={form.agree} onChange={(e) => set('agree', e.target.checked)} />
            <span>
              I agree to the{' '}
              <Link href="/affiliates#terms-title" target="_blank" className="text-[#9BAAFF] underline underline-offset-4">affiliate programme terms</Link>.
            </span>
          </label>
        )}
        <FormError message={error} />
        <button type="submit" disabled={busy} className={primaryBtn}>
          {busy ? 'Saving…' : info.first_setup ? 'Finish set-up' : 'Save new password'}
        </button>
      </form>
    </AuthShell>
  )
}
