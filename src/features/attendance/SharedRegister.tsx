'use client'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import {
  clock,
  getRegister,
  hm,
  registerClockIn,
  registerClockOut,
  STATUS_LABEL,
  type TeamMember,
} from '@/lib/api/attendance'
import { asApiError } from '@/lib/api/errors'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Delete, Expand, Loader2, LogIn, LogOut, Minimize, Search, UserRound } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'

const prettyDate = (day: string) =>
  new Date(`${day}T12:00:00Z`).toLocaleDateString('en-NG', { weekday: 'long', day: 'numeric', month: 'long' })

type Action = { member: TeamMember; kind: 'in' | 'out' }

function stateOf(m: TeamMember): 'out' | 'in' | 'done' | 'marked' {
  const r = m.record
  if (!r) return 'out'
  if (r.status !== 'present') return 'marked'
  return r.check_out_at ? 'done' : 'in'
}

function initials(name: string) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('')
}

/**
 * The shared attendance register: one phone, tablet or laptop at the shop
 * where anyone allowed can clock any staff member in or out. The time always
 * comes from the server, so nobody can pick a different time here.
 */
export function SharedRegister({ owner }: { owner: boolean }) {
  const qc = useQueryClient()
  const q = useQuery({ queryKey: ['attendance', 'register'], queryFn: getRegister, refetchInterval: 30_000, retry: false })
  const [search, setSearch] = useState('')
  const [action, setAction] = useState<Action | null>(null)
  const [full, setFull] = useState(false)
  const [now, setNow] = useState(() => new Date())
  // The clock follows the server's time, not this device's.
  const [skew, setSkew] = useState(0)
  useEffect(() => {
    if (q.data?.now) setSkew(new Date(q.data.now).getTime() - Date.now())
  }, [q.data?.now])
  useEffect(() => {
    const t = setInterval(() => setNow(new Date(Date.now() + skew)), 1000)
    return () => clearInterval(t)
  }, [skew])
  useEffect(() => {
    const onChange = () => setFull(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [])

  const team = useMemo(() => q.data?.team ?? [], [q.data?.team])
  const shown = useMemo(() => {
    const s = search.trim().toLowerCase()
    return s ? team.filter((m) => m.name.toLowerCase().includes(s) || (m.job_title ?? '').toLowerCase().includes(s)) : team
  }, [team, search])
  const counts = useMemo(
    () => ({
      in: team.filter((m) => stateOf(m) === 'in').length,
      done: team.filter((m) => stateOf(m) === 'done').length,
      notIn: team.filter((m) => stateOf(m) === 'out').length,
    }),
    [team],
  )

  const pinNeeded = !!q.data?.pin_required && !owner
  const run = useMutation({
    mutationFn: ({ a, pin }: { a: Action; pin?: string }) =>
      a.kind === 'in' ? registerClockIn(a.member.person_id, { pin }) : registerClockOut(a.member.person_id, { pin }),
    onSuccess: (res) => {
      toast.success(res.message ?? 'Saved.')
      setAction(null)
      setSearch('')
      void qc.invalidateQueries({ queryKey: ['attendance'] })
    },
    onError: (e) => toast.error(asApiError(e).message),
  })
  const start = (a: Action) => (pinNeeded ? setAction(a) : run.mutate({ a }))

  const toggleFull = () => {
    if (document.fullscreenElement) void document.exitFullscreen()
    else void document.getElementById('oga-register')?.requestFullscreen?.()
  }

  if (q.isLoading) return <div className="h-72 animate-pulse rounded-3xl bg-card" />
  if (q.isError)
    return (
      <p role="alert" className="rounded-2xl border border-border p-5 text-sm">
        {asApiError(q.error).message}
      </p>
    )
  const d = q.data!

  return (
    <section id="oga-register" className={`space-y-4 ${full ? 'overflow-y-auto bg-background p-6' : ''}`}>
      <div className="rounded-3xl bg-oga p-6 text-white">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm text-white/75">{prettyDate(d.date)} · Hours {d.settings.work_start}–{d.settings.work_end}</p>
            <p className="mt-1 text-5xl font-bold tabular-nums tracking-tight">
              {now.toLocaleTimeString('en-NG', { hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone: 'Africa/Lagos' })}
            </p>
            {!d.work_day && <p className="mt-1 text-xs text-white/75">Today is not a usual working day.</p>}
          </div>
          <button
            onClick={toggleFull}
            className="flex items-center gap-1.5 rounded-xl bg-white/15 px-3 py-2 text-xs font-medium hover:bg-white/25"
          >
            {full ? <Minimize className="size-4" /> : <Expand className="size-4" />} {full ? 'Exit full screen' : 'Full screen'}
          </button>
        </div>
        <div className="mt-5 flex flex-wrap gap-6 text-sm">
          <span>
            <strong className="text-2xl">{counts.in}</strong> at work
          </span>
          <span>
            <strong className="text-2xl">{counts.done}</strong> gone home
          </span>
          <span>
            <strong className="text-2xl">{counts.notIn}</strong> not in yet
          </span>
        </div>
      </div>

      <label className="relative block">
        <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <input
          className="h-12 w-full rounded-2xl border border-border bg-card pl-11 pr-4 text-base outline-none focus:border-blue-500"
          placeholder="Find a name"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </label>

      {shown.length === 0 && (
        <p className="rounded-2xl border border-border p-6 text-center text-sm text-muted-foreground">
          {team.length ? 'No one matches that name.' : 'No staff on the register yet. The owner can add staff under Staff list.'}
        </p>
      )}

      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((m) => {
          const st = stateOf(m)
          const r = m.record
          const busy = run.isPending && run.variables?.a.member.person_id === m.person_id
          return (
            <li key={m.person_id} className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 oga-card">
              <div className="flex items-center gap-3">
                <span className="grid size-11 shrink-0 place-items-center rounded-full bg-blue-500/15 text-sm font-semibold text-blue-400">
                  {initials(m.name) || <UserRound className="size-5" />}
                </span>
                <div className="min-w-0">
                  <p className="truncate font-semibold">{m.name}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {m.job_title || (m.role === 'owner' ? 'Owner' : m.role === 'staff' ? 'Staff' : 'Staff (no app)')}
                  </p>
                </div>
              </div>
              <p className="min-h-5 text-xs text-muted-foreground">
                {st === 'out' && 'Not in yet'}
                {st === 'in' && r && (
                  <>
                    In since <strong className="text-foreground">{clock(r.check_in_at)}</strong>
                    {r.late && <span className="text-amber-400"> · {r.late_minutes}m late</span>}
                  </>
                )}
                {st === 'done' && r && (
                  <>
                    {clock(r.check_in_at)} – {clock(r.check_out_at)} · {hm(r.worked_minutes)}
                  </>
                )}
                {st === 'marked' && r && <>Recorded as {STATUS_LABEL[r.status].toLowerCase()}</>}
                {r?.recorded_by_name && st !== 'marked' && <span className="block">by {r.recorded_by_name}</span>}
              </p>
              {st === 'out' && (
                <button
                  onClick={() => start({ member: m, kind: 'in' })}
                  disabled={busy}
                  className="flex h-12 items-center justify-center gap-2 rounded-xl bg-emerald-600 font-semibold text-white hover:bg-emerald-500 disabled:opacity-60"
                >
                  {busy ? <Loader2 className="size-5 animate-spin" /> : <LogIn className="size-5" />} Clock in
                </button>
              )}
              {st === 'in' && (
                <button
                  onClick={() => start({ member: m, kind: 'out' })}
                  disabled={busy}
                  className="flex h-12 items-center justify-center gap-2 rounded-xl bg-blue-600 font-semibold text-white hover:bg-blue-500 disabled:opacity-60"
                >
                  {busy ? <Loader2 className="size-5 animate-spin" /> : <LogOut className="size-5" />} Clock out
                </button>
              )}
              {(st === 'done' || st === 'marked') && (
                <p className="flex h-12 items-center justify-center rounded-xl bg-muted text-sm text-muted-foreground">Done for today</p>
              )}
            </li>
          )
        })}
      </ul>
      <p className="text-center text-xs text-muted-foreground">
        Times come from the OgaOS server clock. To change a past time, the owner uses Correct in Team today or Records.
      </p>

      {action && (
        <PinPad
          action={action}
          pending={run.isPending}
          onClose={() => setAction(null)}
          onSubmit={(pin) => run.mutate({ a: action, pin })}
        />
      )}
    </section>
  )
}

function PinPad({ action, pending, onClose, onSubmit }: { action: Action; pending: boolean; onClose: () => void; onSubmit: (pin: string) => void }) {
  const [pin, setPin] = useState('')
  const press = (k: string) => {
    if (pending) return
    if (k === 'del') return setPin((p) => p.slice(0, -1))
    if (pin.length >= 4) return
    const next = pin + k
    setPin(next)
    if (next.length === 4) onSubmit(next)
  }
  // A wrong PIN clears the dots so they can try again.
  useEffect(() => {
    if (!pending && pin.length === 4) {
      const t = setTimeout(() => setPin(''), 400)
      return () => clearTimeout(t)
    }
  }, [pending, pin.length])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (/^[0-9]$/.test(e.key)) press(e.key)
      if (e.key === 'Backspace') press('del')
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-xs">
        <DialogTitle>{action.kind === 'in' ? 'Clock in' : 'Clock out'}</DialogTitle>
        <DialogDescription>{action.member.name}, enter your 4-digit PIN.</DialogDescription>
        <div className="flex justify-center gap-3 py-2" aria-label={`${pin.length} of 4 digits entered`}>
          {[0, 1, 2, 3].map((i) => (
            <span key={i} className={`size-4 rounded-full ${i < pin.length ? 'bg-blue-500' : 'bg-muted'}`} />
          ))}
        </div>
        <div className="grid grid-cols-3 gap-2">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'].map((k) =>
            k === '' ? (
              <span key="blank" />
            ) : (
              <button
                key={k}
                onClick={() => press(k)}
                disabled={pending}
                aria-label={k === 'del' ? 'Delete' : k}
                className="flex h-14 items-center justify-center rounded-xl bg-muted text-xl font-semibold hover:bg-muted/70 disabled:opacity-50"
              >
                {k === 'del' ? <Delete className="size-5" /> : k}
              </button>
            ),
          )}
        </div>
        {pending && <Loader2 className="mx-auto size-5 animate-spin text-muted-foreground" />}
      </DialogContent>
    </Dialog>
  )
}
