'use client'
import api from '@/lib/api/adminClient'
import { asApiError } from '@/lib/api/errors'
import { useAdminAuthStore } from '@/stores/adminAuthStore'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Loader2, UserX } from 'lucide-react'
import { useMemo, useState } from 'react'
import { toast } from 'sonner'

type Leftover = {
  id: string
  name: string
  email: string
  phone: string
  signed_up: string
  verified_at: string | null
  is_active: boolean
  sign_ins: number
  last_sign_in: string | null
  affiliate: boolean
  records: number
}

const when = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString('en-NG', { timeZone: 'Africa/Lagos', dateStyle: 'medium', timeStyle: 'short' }) : '—'
const input = 'h-11 w-full rounded-xl border border-white/10 bg-white/[0.03] px-3 text-sm text-white outline-none focus:border-blue-500'

/** Logins that belong to no business, for example after a fake business was deleted. */
export default function LeftoverLoginsPage() {
  const role = useAdminAuthStore((s) => s.user?.role)
  const qc = useQueryClient()
  const q = useQuery({
    queryKey: ['admin-leftover-logins'],
    queryFn: async () => (await api.get<{ data: Leftover[] }>('/api/admin/accounts/leftovers')).data.data ?? [],
    enabled: role === 'super_admin',
  })
  const [picked, setPicked] = useState<string[]>([])
  const [password, setPassword] = useState('')
  const [reason, setReason] = useState('')
  const rows = useMemo(() => q.data ?? [], [q.data])
  const remove = useMutation({
    mutationFn: async () =>
      (await api.post<{ data: { removed: number; locked: number; skipped: number } }>('/api/admin/accounts/leftovers/remove', { user_ids: picked, password, reason }))
        .data.data,
    onSuccess: (d) => {
      const parts = [`${d.removed} removed`]
      if (d.locked) parts.push(`${d.locked} locked (they have business records)`)
      if (d.skipped) parts.push(`${d.skipped} skipped (they joined a business)`)
      toast.success(parts.join(', '))
      setPicked([])
      setPassword('')
      setReason('')
      void qc.invalidateQueries({ queryKey: ['admin-leftover-logins'] })
    },
    onError: (e) => toast.error(asApiError(e).message),
  })

  if (role !== 'super_admin') return <p className="p-8 text-sm text-gray-400">Only a super administrator can see this page.</p>
  const all = rows.length > 0 && picked.length === rows.length
  const valid = picked.length > 0 && password.length > 0 && reason.trim().length >= 10

  return (
    <main className="mx-auto max-w-5xl space-y-6 p-5 sm:p-8">
      <header>
        <h1 className="flex items-center gap-2 text-2xl font-semibold text-white">
          <UserX className="size-6 text-blue-400" /> Leftover logins
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-gray-400">
          People who belong to no business, usually because their business was deleted. They can&apos;t sign in, but their name, email and phone are
          still stored. Removing them deletes the login, sessions, reset codes, message copies and unsent emails for good. Other users are not affected.
        </p>
      </header>

      <section className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.02]">
        {q.isLoading && <p className="p-6 text-sm text-gray-400">Loading…</p>}
        {q.isError && <p className="p-6 text-sm text-red-400">{asApiError(q.error).message}</p>}
        {!q.isLoading && rows.length === 0 && !q.isError && <p className="p-6 text-center text-sm text-gray-400">No leftover logins. Everything is clean.</p>}
        {rows.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs text-gray-500">
                <tr>
                  <th className="px-4 py-3">
                    <input
                      type="checkbox"
                      aria-label="Choose all"
                      checked={all}
                      onChange={() => setPicked(all ? [] : rows.map((r) => r.id))}
                      className="size-4 accent-blue-600"
                    />
                  </th>
                  {['Person', 'Signed up', 'Email verified', 'Sign-ins', 'Notes'].map((h) => (
                    <th key={h} className="whitespace-nowrap px-4 py-3 font-medium">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const on = picked.includes(r.id)
                  return (
                    <tr key={r.id} className="border-t border-white/5 text-gray-200">
                      <td className="px-4 py-3">
                        <input
                          type="checkbox"
                          aria-label={`Choose ${r.email}`}
                          checked={on}
                          onChange={() => setPicked(on ? picked.filter((x) => x !== r.id) : [...picked, r.id])}
                          className="size-4 accent-blue-600"
                        />
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-white">{r.name || '—'}</p>
                        <p className="text-xs text-gray-400">{r.email}</p>
                        {r.phone && <p className="text-xs text-gray-500">{r.phone}</p>}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-xs">{when(r.signed_up)}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-xs">{r.verified_at ? when(r.verified_at) : 'Not verified'}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-xs">
                        {r.sign_ins}
                        {r.last_sign_in && <span className="block text-gray-500">last {when(r.last_sign_in)}</span>}
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-400">
                        {!r.is_active && <span className="block">Locked</span>}
                        {r.affiliate && <span className="block text-blue-300">Also on the affiliate list (not removed here)</span>}
                        {r.records > 0 && <span className="block text-red-300">Has {r.records} business records: will be locked, not deleted</span>}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {rows.length > 0 && (
        <section className="space-y-3 rounded-2xl border border-white/10 bg-white/[0.02] p-5">
          <h2 className="font-semibold text-white">Remove {picked.length || 'the chosen'} {picked.length === 1 ? 'login' : 'logins'}</h2>
          <label className="block text-xs text-gray-400">
            Reason (kept in the audit log, 10+ characters)
            <input className={input} value={reason} maxLength={1000} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Fake test accounts from throwaway emails" />
          </label>
          <label className="block text-xs text-gray-400">
            Your admin password
            <input className={input} type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </label>
          <button
            onClick={() => remove.mutate()}
            disabled={!valid || remove.isPending}
            className="flex h-11 items-center gap-2 rounded-xl bg-red-600 px-5 text-sm font-semibold text-white hover:bg-red-500 disabled:opacity-40"
          >
            {remove.isPending && <Loader2 className="size-4 animate-spin" />} Delete for good
          </button>
          <p className="text-xs text-gray-500">This can&apos;t be undone. Emails already delivered to their inbox can&apos;t be taken back.</p>
        </section>
      )}
    </main>
  )
}
