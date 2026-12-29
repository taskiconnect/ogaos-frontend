'use client'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import {
  amendRecord,
  checkIn,
  checkOut,
  clock,
  createRecord,
  getSettings,
  getSummary,
  getToday,
  hm,
  listAmendments,
  listRecords,
  saveSettings,
  getRegister,
  SOURCE_LABEL,
  STATUS_LABEL,
  type AttendanceRecord,
  type AttendanceSettings,
  type TeamMember,
} from '@/lib/api/attendance'
import { listStores } from '@/lib/api/business'
import { asApiError } from '@/lib/api/errors'
import { lagosDay } from '@/lib/domain/dates'
import { useAuthStore } from '@/stores/authStore'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { History, Loader2, LogIn, LogOut, Pencil, Plus } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { SharedRegister } from './SharedRegister'
import { StaffList } from './StaffList'

const input = 'h-11 w-full rounded-xl border border-border bg-background px-3 text-sm outline-none focus:border-blue-500'
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

function addDays(day: string, n: number) {
  const d = new Date(`${day}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}
const prettyDate = (day: string) =>
  new Date(`${day}T12:00:00Z`).toLocaleDateString('en-NG', { weekday: 'short', day: 'numeric', month: 'short' })
/** Lagos wall-clock time (HH:MM) of an instant. */
const hhmm = (iso: string | null) =>
  iso ? new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Africa/Lagos' }) : ''
/** Instant for a Lagos day and HH:MM (Lagos is UTC+1 all year). */
const at = (day: string, time: string) => `${day}T${time}:00+01:00`

export function StatusChip({ r }: { r: AttendanceRecord | null }) {
  if (!r) return <span className="rounded-full bg-muted px-2.5 py-1 text-xs text-muted-foreground">Not in yet</span>
  if (r.status !== 'present')
    return (
      <span className={`rounded-full px-2.5 py-1 text-xs ${r.status === 'absent' ? 'bg-red-500/10 text-red-400' : 'bg-slate-500/15 text-slate-300'}`}>
        {STATUS_LABEL[r.status]}
      </span>
    )
  return (
    <span className="flex flex-wrap gap-1.5">
      <span className="rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs text-emerald-400">
        {r.check_out_at ? `${clock(r.check_in_at)} – ${clock(r.check_out_at)}` : `In since ${clock(r.check_in_at)}`}
      </span>
      {r.late && <span className="rounded-full bg-amber-500/10 px-2.5 py-1 text-xs text-amber-400">Late {r.late_minutes}m</span>}
      {r.left_early && <span className="rounded-full bg-amber-500/10 px-2.5 py-1 text-xs text-amber-400">Left {r.early_minutes}m early</span>}
      {r.amended && <span className="rounded-full bg-violet-500/10 px-2.5 py-1 text-xs text-violet-300">Corrected</span>}
    </span>
  )
}

type Tab = 'mine' | 'shared' | 'today' | 'records' | 'summary' | 'staff' | 'hours'

export default function AttendancePage() {
  const owner = useAuthStore((s) => s.user?.role) === 'owner'
  const [tab, setTab] = useState<Tab>(owner ? 'shared' : 'mine')
  // Staff see the shared register only if the owner allows them.
  const access = useQuery({ queryKey: ['attendance', 'register'], queryFn: getRegister, retry: false, enabled: !owner })
  const staffShared = !owner && access.isSuccess
  const tabs: (readonly [Tab, string])[] = owner
    ? [
        ['shared', 'Shared register'],
        ['today', 'Team today'],
        ['records', 'Records'],
        ['summary', 'Summary'],
        ['staff', 'Staff list'],
        ['hours', 'Hours'],
        ['mine', 'My check-in'],
      ]
    : staffShared
      ? [
          ['mine', 'My attendance'],
          ['shared', 'Shared register'],
        ]
      : []
  return (
    <main className="mx-auto max-w-5xl space-y-6 p-5 pb-24 sm:p-8">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Attendance</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {owner
            ? 'Clock everyone in from one shared phone or laptop, and see who is at work.'
            : 'Check in when you arrive and check out when you leave.'}
        </p>
      </header>
      {tabs.length > 0 && (
          <nav className="flex gap-1 overflow-x-auto rounded-xl bg-muted/50 p-1 text-sm" aria-label="Attendance views">
            {tabs.map(([k, label]) => (
              <button
                key={k}
                onClick={() => setTab(k)}
                aria-current={tab === k ? 'page' : undefined}
                className={`whitespace-nowrap rounded-lg px-4 py-2 ${tab === k ? 'bg-background font-semibold shadow' : 'text-muted-foreground'}`}
              >
                {label}
              </button>
            ))}
          </nav>
      )}
      {tab === 'mine' && <MyDay />}
      {tab === 'mine' && !owner && <MyHistory />}
      {tab === 'shared' && (owner || staffShared) && <SharedRegister owner={owner} />}
      {owner && tab === 'today' && <TeamToday />}
      {owner && tab === 'records' && <Register />}
      {owner && tab === 'summary' && <Summary />}
      {owner && tab === 'staff' && <StaffList />}
      {owner && tab === 'hours' && <Hours />}
    </main>
  )
}

function MyDay() {
  const qc = useQueryClient()
  const today = useQuery({ queryKey: ['attendance', 'today'], queryFn: getToday, refetchInterval: 60_000 })
  const stores = useQuery({ queryKey: ['stores'], queryFn: listStores, retry: false, staleTime: 300_000 })
  const [storeId, setStoreId] = useState('')
  const [notes, setNotes] = useState('')
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30_000)
    return () => clearInterval(t)
  }, [])
  const done = (res: { message?: string }) => {
    toast.success(res.message ?? 'Saved.')
    setNotes('')
    void qc.invalidateQueries({ queryKey: ['attendance'] })
  }
  const inM = useMutation({ mutationFn: () => checkIn({ store_id: storeId || undefined, notes: notes || undefined }), onSuccess: done, onError: (e) => toast.error(asApiError(e).message) })
  const outM = useMutation({ mutationFn: () => checkOut({ notes: notes || undefined }), onSuccess: done, onError: (e) => toast.error(asApiError(e).message) })

  if (today.isLoading) return <div className="h-48 animate-pulse rounded-3xl bg-card" />
  if (today.isError)
    return (
      <p role="alert" className="rounded-2xl border border-border p-5 text-sm">
        {asApiError(today.error).message}{' '}
        <button className="text-blue-400" onClick={() => void today.refetch()}>
          Try again
        </button>
      </p>
    )
  const t = today.data!
  const r = t.mine
  const activeStores = (stores.data ?? []).filter((s) => s.is_active)
  const state = !r ? 'out' : r.status !== 'present' ? 'marked' : r.check_out_at ? 'done' : 'in'

  return (
    <section className="rounded-3xl border border-border bg-card p-6 oga-card">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm text-muted-foreground">{prettyDate(t.date)} · Hours {t.settings.work_start}–{t.settings.work_end}</p>
          <p className="mt-1 text-4xl font-bold tabular-nums tracking-tight">
            {now.toLocaleTimeString('en-NG', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Lagos' })}
          </p>
          {!t.work_day && !r && <p className="mt-1 text-xs text-muted-foreground">Today is not a usual working day.</p>}
        </div>
        <StatusChip r={r} />
      </div>

      {state === 'done' && r && (
        <p className="mt-5 rounded-2xl bg-emerald-500/10 p-4 text-sm text-emerald-300">
          You worked {hm(r.worked_minutes)} today. See you next time!
        </p>
      )}
      {state === 'marked' && r && (
        <p className="mt-5 rounded-2xl bg-muted p-4 text-sm">
          Today is recorded as <strong>{STATUS_LABEL[r.status].toLowerCase()}</strong> for you. Speak to the business owner if this is wrong.
        </p>
      )}
      {(state === 'out' || state === 'in') && (
        <div className="mt-5 space-y-3">
          {state === 'out' && activeStores.length > 1 && (
            <select className={input} value={storeId} onChange={(e) => setStoreId(e.target.value)} aria-label="Branch">
              <option value="">Which branch are you at? (optional)</option>
              {activeStores.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          )}
          <input className={input} placeholder="Note (optional)" value={notes} maxLength={500} onChange={(e) => setNotes(e.target.value)} />
          {state === 'out' ? (
            <button
              onClick={() => inM.mutate()}
              disabled={inM.isPending}
              className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 text-base font-semibold text-white hover:bg-emerald-500 disabled:opacity-60"
            >
              {inM.isPending ? <Loader2 className="size-5 animate-spin" /> : <LogIn className="size-5" />} Check in
            </button>
          ) : (
            <button
              onClick={() => outM.mutate()}
              disabled={outM.isPending}
              className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-blue-600 text-base font-semibold text-white hover:bg-blue-500 disabled:opacity-60"
            >
              {outM.isPending ? <Loader2 className="size-5 animate-spin" /> : <LogOut className="size-5" />} Check out
            </button>
          )}
        </div>
      )}
    </section>
  )
}

function MyHistory() {
  const to = lagosDay()
  const from = addDays(to, -30)
  const q = useQuery({ queryKey: ['attendance', 'records', 'mine', from, to], queryFn: () => listRecords({ from, to }) })
  return (
    <section className="rounded-2xl border border-border bg-card">
      <h2 className="border-b border-border px-5 py-4 font-semibold">Your last 30 days</h2>
      <RecordsTable rows={q.data ?? []} loading={q.isLoading} showName={false} />
    </section>
  )
}

function RecordsTable({ rows, loading, showName, onEdit }: { rows: AttendanceRecord[]; loading: boolean; showName: boolean; onEdit?: (r: AttendanceRecord) => void }) {
  if (loading) return <p className="p-6 text-sm text-muted-foreground">Loading…</p>
  if (!rows.length) return <p className="p-6 text-center text-sm text-muted-foreground">No attendance recorded for these days.</p>
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="text-xs text-muted-foreground">
          <tr>
            {['Day', ...(showName ? ['Staff'] : []), 'Status', 'Hours', 'Branch', ''].map((h) => (
              <th key={h} className="whitespace-nowrap px-5 py-3 font-medium">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className="border-t border-border">
              <td className="whitespace-nowrap px-5 py-3">{prettyDate(r.work_date)}</td>
              {showName && <td className="whitespace-nowrap px-5 py-3 font-medium">{r.staff_name}</td>}
              <td className="px-5 py-3">
                <StatusChip r={r} />
              </td>
              <td className="whitespace-nowrap px-5 py-3 tabular-nums">{r.status === 'present' && r.check_out_at ? hm(r.worked_minutes) : '—'}</td>
              <td className="whitespace-nowrap px-5 py-3 text-muted-foreground">{r.store_name ?? '—'}</td>
              <td className="px-5 py-3 text-right">
                {onEdit && (
                  <button onClick={() => onEdit(r)} className="rounded-lg p-2 hover:bg-muted" aria-label={`Correct ${r.staff_name}'s record for ${r.work_date}`}>
                    <Pencil className="size-4" />
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

type Editing = { record: AttendanceRecord } | { member: { person_id: string; name: string }; date: string }

function TeamToday() {
  const q = useQuery({ queryKey: ['attendance', 'today'], queryFn: getToday })
  const [editing, setEditing] = useState<Editing | null>(null)
  const team: TeamMember[] = q.data?.team ?? []
  const counts = useMemo(() => {
    const present = team.filter((m) => m.record?.status === 'present')
    return { inNow: present.filter((m) => !m.record?.check_out_at).length, late: present.filter((m) => m.record?.late).length, notIn: team.filter((m) => !m.record).length }
  }, [team])
  return (
    <section className="rounded-2xl border border-border bg-card">
      <div className="flex flex-wrap gap-6 border-b border-border px-5 py-4 text-sm">
        <span>
          <strong className="text-lg">{counts.inNow}</strong> at work
        </span>
        <span>
          <strong className="text-lg text-amber-400">{counts.late}</strong> late
        </span>
        <span>
          <strong className="text-lg text-muted-foreground">{counts.notIn}</strong> not in yet
        </span>
      </div>
      {q.isLoading && <p className="p-6 text-sm text-muted-foreground">Loading…</p>}
      <ul>
        {team.map((m) => (
          <li key={m.person_id} className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-5 py-3 first:border-t-0">
            <div>
              <p className="font-medium">{m.name}</p>
              <p className="text-xs capitalize text-muted-foreground">{m.job_title || m.role || 'Staff (no app)'}</p>
            </div>
            <div className="flex items-center gap-3">
              <StatusChip r={m.record} />
              <button
                onClick={() => setEditing(m.record ? { record: m.record } : { member: m, date: q.data!.date })}
                className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs hover:bg-muted"
              >
                {m.record ? <Pencil className="size-3.5" /> : <Plus className="size-3.5" />}
                {m.record ? 'Correct' : 'Record'}
              </button>
            </div>
          </li>
        ))}
      </ul>
      {editing && <RecordDialog editing={editing} onClose={() => setEditing(null)} />}
    </section>
  )
}

function Register() {
  const today = lagosDay()
  const [from, setFrom] = useState(addDays(today, -6))
  const [to, setTo] = useState(today)
  const [personId, setPersonId] = useState('')
  const team = useQuery({ queryKey: ['attendance', 'today'], queryFn: getToday })
  const q = useQuery({
    queryKey: ['attendance', 'records', from, to, personId],
    queryFn: () => listRecords({ from, to, person_id: personId || undefined }),
  })
  const [editing, setEditing] = useState<Editing | null>(null)
  const [adding, setAdding] = useState(false)
  return (
    <section className="rounded-2xl border border-border bg-card">
      <div className="flex flex-wrap items-end gap-3 border-b border-border p-4">
        <label className="text-xs text-muted-foreground">
          From
          <input type="date" className={input} value={from} max={to} onChange={(e) => setFrom(e.target.value)} />
        </label>
        <label className="text-xs text-muted-foreground">
          To
          <input type="date" className={input} value={to} min={from} max={today} onChange={(e) => setTo(e.target.value)} />
        </label>
        <label className="min-w-40 flex-1 text-xs text-muted-foreground">
          Staff
          <select className={input} value={personId} onChange={(e) => setPersonId(e.target.value)}>
            <option value="">Everyone</option>
            {(team.data?.team ?? []).map((m) => (
              <option key={m.person_id} value={m.person_id}>
                {m.name}
              </option>
            ))}
          </select>
        </label>
        <button onClick={() => setAdding(true)} className="flex h-11 items-center gap-1.5 rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white">
          <Plus className="size-4" /> Add a day
        </button>
      </div>
      {q.isError ? (
        <p role="alert" className="p-6 text-sm">
          {asApiError(q.error).message}
        </p>
      ) : (
        <RecordsTable rows={q.data ?? []} loading={q.isLoading} showName onEdit={(record) => setEditing({ record })} />
      )}
      {editing && <RecordDialog editing={editing} onClose={() => setEditing(null)} />}
      {adding && <PickMember team={team.data?.team ?? []} onPick={(member, date) => (setAdding(false), setEditing({ member, date }))} onClose={() => setAdding(false)} />}
    </section>
  )
}

function PickMember({ team, onPick, onClose }: { team: TeamMember[]; onPick: (m: { person_id: string; name: string }, date: string) => void; onClose: () => void }) {
  const [user, setUser] = useState(team[0]?.person_id ?? '')
  const [date, setDate] = useState(lagosDay())
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-sm">
        <DialogTitle>Add a day</DialogTitle>
        <DialogDescription>For a day someone forgot to check in, or was absent or on leave.</DialogDescription>
        <select className={input} value={user} onChange={(e) => setUser(e.target.value)}>
          {team.map((m) => (
            <option key={m.person_id} value={m.person_id}>
              {m.name}
            </option>
          ))}
        </select>
        <input type="date" className={input} value={date} max={lagosDay()} onChange={(e) => setDate(e.target.value)} />
        <button
          disabled={!user || !date}
          onClick={() => onPick({ person_id: user, name: team.find((m) => m.person_id === user)?.name ?? '' }, date)}
          className="h-11 rounded-xl bg-blue-600 font-semibold text-white disabled:opacity-40"
        >
          Continue
        </button>
      </DialogContent>
    </Dialog>
  )
}

function RecordDialog({ editing, onClose }: { editing: Editing; onClose: () => void }) {
  const qc = useQueryClient()
  const rec = 'record' in editing ? editing.record : null
  const day = rec ? rec.work_date : (editing as { date: string }).date
  const name = rec ? rec.staff_name : (editing as { member: { name: string } }).member.name
  const [status, setStatus] = useState<AttendanceRecord['status']>(rec?.status ?? 'present')
  const [inTime, setInTime] = useState(hhmm(rec?.check_in_at ?? null))
  const [outTime, setOutTime] = useState(hhmm(rec?.check_out_at ?? null))
  const [notes, setNotes] = useState(rec?.notes ?? '')
  const [reason, setReason] = useState('')
  const history = useQuery({ queryKey: ['attendance', 'amendments', rec?.id], queryFn: () => listAmendments(rec!.id), enabled: !!rec })

  const save = useMutation({
    mutationFn: () => {
      const present = status === 'present'
      const checkInAt = present && inTime ? at(day, inTime) : null
      let checkOutAt = present && outTime ? at(day, outTime) : null
      if (checkInAt && checkOutAt && outTime < inTime) checkOutAt = at(addDays(day, 1), outTime) // night shift
      const body = { status, check_in_at: checkInAt, check_out_at: checkOutAt, notes, reason }
      return rec
        ? amendRecord(rec.id, { ...body, clear_check_out: present && !outTime, version: rec.version })
        : createRecord({ ...body, person_id: (editing as { member: { person_id: string } }).member.person_id, work_date: day })
    },
    onSuccess: (res) => {
      toast.success(res.message ?? 'Saved.')
      void qc.invalidateQueries({ queryKey: ['attendance'] })
      onClose()
    },
    onError: (e) => toast.error(asApiError(e).message),
  })

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
        <DialogTitle>{rec ? 'Correct attendance' : 'Record attendance'}</DialogTitle>
        <DialogDescription>
          {name} · {prettyDate(day)}
        </DialogDescription>
        <div className="grid grid-cols-4 gap-1 rounded-xl bg-muted/50 p-1 text-xs">
          {(Object.keys(STATUS_LABEL) as AttendanceRecord['status'][]).map((s) => (
            <button key={s} onClick={() => setStatus(s)} className={`rounded-lg py-2 ${status === s ? 'bg-background font-semibold shadow' : 'text-muted-foreground'}`}>
              {STATUS_LABEL[s]}
            </button>
          ))}
        </div>
        {status === 'present' && (
          <div className="grid grid-cols-2 gap-3">
            <label className="text-xs text-muted-foreground">
              Arrived
              <input type="time" className={input} value={inTime} onChange={(e) => setInTime(e.target.value)} />
            </label>
            <label className="text-xs text-muted-foreground">
              Left (optional)
              <input type="time" className={input} value={outTime} onChange={(e) => setOutTime(e.target.value)} />
            </label>
          </div>
        )}
        <input className={input} placeholder="Note (optional)" value={notes} onChange={(e) => setNotes(e.target.value)} />
        <label className="text-xs text-muted-foreground">
          Reason for this {rec ? 'correction' : 'record'} (kept in the history)
          <input className={input} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Forgot to check in; arrived 8:05" />
        </label>
        <button
          onClick={() => save.mutate()}
          disabled={save.isPending || reason.trim().length < 3 || (status === 'present' && !inTime)}
          className="h-11 rounded-xl bg-blue-600 font-semibold text-white disabled:opacity-40"
        >
          {save.isPending ? 'Saving…' : 'Save'}
        </button>
        {rec && (
          <section className="space-y-2 border-t border-border pt-3">
            <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <History className="size-3.5" /> History
            </p>
            <p className="text-xs text-muted-foreground">
              {SOURCE_LABEL[rec.source]}
              {rec.recorded_by_name && rec.source !== 'self' ? ` by ${rec.recorded_by_name}` : ''} on {new Date(rec.created_at).toLocaleString('en-NG', { timeZone: 'Africa/Lagos' })}
            </p>
            {(history.data ?? []).map((a) => (
              <div key={a.id} className="rounded-lg bg-muted/50 p-2.5 text-xs">
                <p>
                  <strong>{a.changed_by}</strong> {a.action === 'created' ? 'added this record' : 'corrected this record'} ·{' '}
                  {new Date(a.created_at).toLocaleString('en-NG', { timeZone: 'Africa/Lagos', dateStyle: 'medium', timeStyle: 'short' })}
                </p>
                <p className="mt-1 text-muted-foreground">“{a.reason}”</p>
                {a.before && (
                  <p className="mt-1 text-muted-foreground">
                    Was: {a.before.status} {a.before.check_in_at ? `${clock(a.before.check_in_at)}–${clock(a.before.check_out_at ?? null)}` : ''} → Now: {a.after.status}{' '}
                    {a.after.check_in_at ? `${clock(a.after.check_in_at)}–${clock(a.after.check_out_at ?? null)}` : ''}
                  </p>
                )}
              </div>
            ))}
          </section>
        )}
      </DialogContent>
    </Dialog>
  )
}

function Summary() {
  const today = lagosDay()
  const [month, setMonth] = useState(today.slice(0, 7))
  const from = `${month}-01`
  const last = new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0)).toISOString().slice(0, 10)
  const to = last > today ? today : last
  const q = useQuery({ queryKey: ['attendance', 'summary', from, to], queryFn: () => getSummary({ from, to }), enabled: from <= today })
  return (
    <section className="rounded-2xl border border-border bg-card">
      <div className="flex items-center justify-between gap-3 border-b border-border p-4">
        <input type="month" className={`${input} max-w-48`} value={month} max={today.slice(0, 7)} onChange={(e) => setMonth(e.target.value)} />
        <p className="text-xs text-muted-foreground">Up to {prettyDate(to)}</p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="text-xs text-muted-foreground">
            <tr>
              {['Staff', 'Days present', 'Late', 'Left early', 'Absent', 'Leave', 'Hours worked'].map((h) => (
                <th key={h} className="whitespace-nowrap px-5 py-3 font-medium">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(q.data?.staff ?? []).map((s) => (
              <tr key={s.person_id} className="border-t border-border tabular-nums">
                <td className="whitespace-nowrap px-5 py-3 font-medium">{s.name}</td>
                <td className="px-5 py-3">{s.present}</td>
                <td className="px-5 py-3">
                  {s.late}
                  {s.late > 0 && <span className="ml-1 text-xs text-muted-foreground">({hm(s.late_minutes)})</span>}
                </td>
                <td className="px-5 py-3">{s.left_early}</td>
                <td className="px-5 py-3">{s.absent}</td>
                <td className="px-5 py-3">{s.leave}</td>
                <td className="px-5 py-3">{hm(s.worked_minutes)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {q.isLoading && <p className="p-6 text-sm text-muted-foreground">Loading…</p>}
      </div>
    </section>
  )
}

function Hours() {
  const qc = useQueryClient()
  const q = useQuery({ queryKey: ['attendance', 'settings'], queryFn: getSettings })
  const [s, setS] = useState<AttendanceSettings | null>(null)
  useEffect(() => {
    if (q.data) setS(q.data)
  }, [q.data])
  const save = useMutation({
    mutationFn: () => saveSettings(s!),
    onSuccess: (res) => {
      toast.success(res.message ?? 'Saved.')
      void qc.invalidateQueries({ queryKey: ['attendance'] })
    },
    onError: (e) => toast.error(asApiError(e).message),
  })
  if (!s) return <div className="h-40 animate-pulse rounded-2xl bg-card" />
  return (
    <section className="space-y-4 rounded-2xl border border-border bg-card p-5 oga-card">
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="text-xs text-muted-foreground">
          Opening time
          <input type="time" className={input} value={s.work_start} onChange={(e) => setS({ ...s, work_start: e.target.value })} />
        </label>
        <label className="text-xs text-muted-foreground">
          Closing time
          <input type="time" className={input} value={s.work_end} onChange={(e) => setS({ ...s, work_end: e.target.value })} />
        </label>
        <label className="text-xs text-muted-foreground">
          Minutes allowed before “late”
          <input type="number" min={0} max={180} className={input} value={s.grace_minutes} onChange={(e) => setS({ ...s, grace_minutes: Number(e.target.value) })} />
        </label>
      </div>
      <div>
        <p className="mb-2 text-xs text-muted-foreground">Working days</p>
        <div className="flex flex-wrap gap-2">
          {DAYS.map((d, i) => {
            const on = s.work_days.includes(i + 1)
            return (
              <button
                key={d}
                aria-pressed={on}
                onClick={() => setS({ ...s, work_days: on ? s.work_days.filter((x) => x !== i + 1) : [...s.work_days, i + 1].sort() })}
                className={`h-10 w-14 rounded-xl border text-sm ${on ? 'border-blue-500 bg-blue-500/15 font-semibold' : 'border-border text-muted-foreground'}`}
              >
                {d}
              </button>
            )
          })}
        </div>
      </div>
      <p className="text-xs text-muted-foreground">Changes apply to new records. Past records keep the hours that applied on the day.</p>
      <button onClick={() => save.mutate()} disabled={save.isPending} className="h-11 rounded-xl bg-blue-600 px-6 font-semibold text-white disabled:opacity-50">
        {save.isPending ? 'Saving…' : 'Save working hours'}
      </button>
    </section>
  )
}
