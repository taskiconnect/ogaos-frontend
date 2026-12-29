'use client'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import {
  addPerson,
  getRegisterSettings,
  listPeople,
  saveRegisterSettings,
  setPersonPin,
  updatePerson,
  type AttendancePerson,
  type RegisterSettings,
} from '@/lib/api/attendance'
import { asApiError } from '@/lib/api/errors'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { KeyRound, Pencil, Plus, UserRound } from 'lucide-react'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'

const input = 'h-11 w-full rounded-xl border border-border bg-background px-3 text-sm outline-none focus:border-blue-500'

/** Everyone whose attendance is kept, including staff with no phone or OgaOS login. */
export function StaffList() {
  const q = useQuery({ queryKey: ['attendance', 'people'], queryFn: listPeople })
  const [editing, setEditing] = useState<AttendancePerson | 'new' | null>(null)
  const [pinFor, setPinFor] = useState<AttendancePerson | null>(null)
  const people = q.data ?? []
  const active = people.filter((p) => p.is_active)
  const inactive = people.filter((p) => !p.is_active)

  const row = (p: AttendancePerson) => (
    <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-5 py-3 first:border-t-0">
      <div className="flex min-w-0 items-center gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-blue-500/15 text-blue-400">
          <UserRound className="size-4" />
        </span>
        <div className="min-w-0">
          <p className={`truncate font-medium ${p.is_active ? '' : 'text-muted-foreground line-through'}`}>{p.name}</p>
          <p className="truncate text-xs text-muted-foreground">
            {[p.job_title, p.has_login ? (p.role === 'owner' ? 'Owner · uses OgaOS' : 'Uses OgaOS') : 'No OgaOS login', p.phone]
              .filter(Boolean)
              .join(' · ')}
          </p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <span className={`rounded-full px-2.5 py-1 text-xs ${p.has_pin ? 'bg-emerald-500/10 text-emerald-400' : 'bg-muted text-muted-foreground'}`}>
          {p.has_pin ? 'PIN set' : 'No PIN'}
        </span>
        <button onClick={() => setPinFor(p)} className="rounded-lg p-2 hover:bg-muted" aria-label={`Set PIN for ${p.name}`}>
          <KeyRound className="size-4" />
        </button>
        <button onClick={() => setEditing(p)} className="rounded-lg p-2 hover:bg-muted" aria-label={`Edit ${p.name}`}>
          <Pencil className="size-4" />
        </button>
      </div>
    </li>
  )

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
          <div>
            <h2 className="font-semibold">Staff list</h2>
            <p className="text-xs text-muted-foreground">Staff who use OgaOS appear here by themselves. Add anyone else, such as cleaners or drivers.</p>
          </div>
          <button onClick={() => setEditing('new')} className="flex h-10 items-center gap-1.5 rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white">
            <Plus className="size-4" /> Add staff
          </button>
        </div>
        {q.isLoading && <p className="p-6 text-sm text-muted-foreground">Loading…</p>}
        {q.isError && (
          <p role="alert" className="p-6 text-sm">
            {asApiError(q.error).message}
          </p>
        )}
        <ul>{active.map(row)}</ul>
        {inactive.length > 0 && (
          <details className="border-t border-border">
            <summary className="cursor-pointer px-5 py-3 text-xs text-muted-foreground">No longer working here ({inactive.length})</summary>
            <ul>{inactive.map(row)}</ul>
          </details>
        )}
      </section>
      <RegisterAccess people={active} />
      {editing && <PersonDialog person={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
      {pinFor && <PinDialog person={pinFor} onClose={() => setPinFor(null)} />}
    </div>
  )
}

function PersonDialog({ person, onClose }: { person: AttendancePerson | null; onClose: () => void }) {
  const qc = useQueryClient()
  const [name, setName] = useState(person?.name ?? '')
  const [phone, setPhone] = useState(person?.phone ?? '')
  const [title, setTitle] = useState(person?.job_title ?? '')
  const done = (res: { message?: string }) => {
    toast.success(res.message ?? 'Saved.')
    void qc.invalidateQueries({ queryKey: ['attendance'] })
    onClose()
  }
  const save = useMutation({
    mutationFn: () =>
      person
        ? updatePerson(person.id, { ...(person.has_login ? {} : { name }), phone, job_title: title })
        : addPerson({ name, phone: phone || undefined, job_title: title || undefined }),
    onSuccess: done,
    onError: (e) => toast.error(asApiError(e).message),
  })
  const toggle = useMutation({
    mutationFn: () => updatePerson(person!.id, { is_active: !person!.is_active }),
    onSuccess: done,
    onError: (e) => toast.error(asApiError(e).message),
  })
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-sm">
        <DialogTitle>{person ? 'Edit staff' : 'Add staff'}</DialogTitle>
        <DialogDescription>{person?.has_login ? 'Their name comes from their OgaOS account.' : 'They do not need a phone or an OgaOS login.'}</DialogDescription>
        <label className="text-xs text-muted-foreground">
          Full name
          <input className={input} value={name} disabled={!!person?.has_login} maxLength={120} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="text-xs text-muted-foreground">
          Role (optional)
          <input className={input} value={title} maxLength={80} placeholder="e.g. Cleaner, Driver, Sales girl" onChange={(e) => setTitle(e.target.value)} />
        </label>
        <label className="text-xs text-muted-foreground">
          Phone (optional)
          <input className={input} value={phone} inputMode="tel" maxLength={20} onChange={(e) => setPhone(e.target.value)} />
        </label>
        <button
          onClick={() => save.mutate()}
          disabled={save.isPending || name.trim().length < 2}
          className="h-11 rounded-xl bg-blue-600 font-semibold text-white disabled:opacity-40"
        >
          {save.isPending ? 'Saving…' : 'Save'}
        </button>
        {person && !person.has_login && (
          <button onClick={() => toggle.mutate()} disabled={toggle.isPending} className="h-10 rounded-xl border border-border text-sm hover:bg-muted">
            {person.is_active ? 'No longer works here' : 'Bring back to the register'}
          </button>
        )}
        {person && !person.has_login && person.is_active && (
          <p className="text-xs text-muted-foreground">Their past attendance is kept and still shows in summaries.</p>
        )}
      </DialogContent>
    </Dialog>
  )
}

function PinDialog({ person, onClose }: { person: AttendancePerson; onClose: () => void }) {
  const qc = useQueryClient()
  const [pin, setPin] = useState('')
  const save = useMutation({
    mutationFn: (value: string) => setPersonPin(person.id, value),
    onSuccess: (res) => {
      toast.success(res.message ?? 'Saved.')
      void qc.invalidateQueries({ queryKey: ['attendance'] })
      onClose()
    },
    onError: (e) => toast.error(asApiError(e).message),
  })
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-xs">
        <DialogTitle>PIN for {person.name}</DialogTitle>
        <DialogDescription>A 4-digit PIN they type on the shared register. Only you can set or change it.</DialogDescription>
        <input
          className={`${input} text-center text-2xl tracking-[0.6em]`}
          value={pin}
          inputMode="numeric"
          autoComplete="off"
          maxLength={4}
          onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
          aria-label="New PIN"
        />
        <button
          onClick={() => save.mutate(pin)}
          disabled={save.isPending || pin.length !== 4}
          className="h-11 rounded-xl bg-blue-600 font-semibold text-white disabled:opacity-40"
        >
          Save PIN
        </button>
        {person.has_pin && (
          <button onClick={() => save.mutate('')} disabled={save.isPending} className="h-10 rounded-xl border border-border text-sm hover:bg-muted">
            Remove PIN
          </button>
        )}
      </DialogContent>
    </Dialog>
  )
}

function RegisterAccess({ people }: { people: AttendancePerson[] }) {
  const qc = useQueryClient()
  const q = useQuery({ queryKey: ['attendance', 'register-settings'], queryFn: getRegisterSettings })
  const [s, setS] = useState<RegisterSettings | null>(null)
  useEffect(() => {
    if (q.data) setS(q.data)
  }, [q.data])
  const save = useMutation({
    mutationFn: () => saveRegisterSettings(s!),
    onSuccess: (res) => {
      toast.success(res.message ?? 'Saved.')
      void qc.invalidateQueries({ queryKey: ['attendance'] })
    },
    onError: (e) => toast.error(asApiError(e).message),
  })
  if (!s) return <div className="h-40 animate-pulse rounded-2xl bg-card" />
  const staffWithLogin = people.filter((p) => p.has_login && p.role === 'staff' && p.user_id)
  const noPin = people.filter((p) => !p.has_pin).length
  return (
    <section className="space-y-4 rounded-2xl border border-border bg-card p-5 oga-card">
      <div>
        <h2 className="font-semibold">Shared register</h2>
        <p className="text-xs text-muted-foreground">Who can clock staff in and out on the shop's shared phone or laptop. You always can.</p>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {(
          [
            ['everyone', 'All staff', 'Any staff member signed in to OgaOS can use it.'],
            ['chosen', 'Only staff I choose', 'Pick who can use it below.'],
          ] as const
        ).map(([mode, label, hint]) => (
          <button
            key={mode}
            onClick={() => setS({ ...s, mode })}
            aria-pressed={s.mode === mode}
            className={`rounded-xl border p-3 text-left ${s.mode === mode ? 'border-blue-500 bg-blue-500/10' : 'border-border'}`}
          >
            <p className="text-sm font-semibold">{label}</p>
            <p className="text-xs text-muted-foreground">{hint}</p>
          </button>
        ))}
      </div>
      {s.mode === 'chosen' && (
        <div className="space-y-2">
          {staffWithLogin.length === 0 && <p className="text-xs text-muted-foreground">No staff use OgaOS yet, so only you can use the register.</p>}
          {staffWithLogin.map((p) => {
            const on = s.user_ids.includes(p.user_id!)
            return (
              <label key={p.id} className="flex items-center gap-3 rounded-xl border border-border px-3 py-2 text-sm">
                <input
                  type="checkbox"
                  checked={on}
                  onChange={() => setS({ ...s, user_ids: on ? s.user_ids.filter((x) => x !== p.user_id) : [...s.user_ids, p.user_id!] })}
                  className="size-4 accent-blue-600"
                />
                {p.name}
              </label>
            )
          })}
        </div>
      )}
      <label className="flex items-start gap-3 rounded-xl border border-border p-3">
        <input type="checkbox" checked={s.pin_required} onChange={(e) => setS({ ...s, pin_required: e.target.checked })} className="mt-0.5 size-4 accent-blue-600" />
        <span>
          <span className="block text-sm font-semibold">Ask for each person's PIN</span>
          <span className="block text-xs text-muted-foreground">
            Stops one person clocking in for a friend. After 5 wrong PINs, that person is locked for 15 minutes. You are never asked for a PIN.
            {s.pin_required && noPin > 0 && ` ${noPin} ${noPin === 1 ? 'person has' : 'people have'} no PIN yet — set them with the key button above.`}
          </span>
        </span>
      </label>
      <button onClick={() => save.mutate()} disabled={save.isPending} className="h-11 rounded-xl bg-blue-600 px-6 font-semibold text-white disabled:opacity-50">
        {save.isPending ? 'Saving…' : 'Save register settings'}
      </button>
    </section>
  )
}
