'use client'
import { lagosDay } from '@/lib/domain/dates'
import type { Sale } from '@/lib/api/types'
import { Eye, EyeOff, Zap } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useState } from 'react'

const KEY = 'ogaos:hide-amounts'
const naira = (kobo: number) => `₦${Math.round(kobo / 100).toLocaleString('en-NG')}`
const dayOf = (iso: string) => lagosDay(new Date(iso))

/** Balance-style card: today's sales in large type, tap the eye to hide or show amounts. */
export function TodayCard({ sales, loading, error }: { sales: Sale[]; loading: boolean; error: boolean }) {
  const [hidden, setHidden] = useState(false)
  useEffect(() => {
    try {
      setHidden(localStorage.getItem(KEY) === '1')
    } catch {}
  }, [])
  const toggle = () => {
    setHidden((h) => {
      try {
        localStorage.setItem(KEY, h ? '0' : '1')
      } catch {}
      return !h
    })
  }

  const today = lagosDay()
  const todays = sales.filter((s) => dayOf(s.created_at) === today)
  const total = todays.reduce((t, s) => t + s.total_amount, 0)
  const received = todays.reduce((t, s) => t + s.amount_paid, 0)
  const owed = total - received
  const mask = (v: string) => (hidden ? '₦ ••••' : v)

  return (
    <section
      aria-label="Today's sales"
      className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800 p-6 text-white shadow-xl shadow-blue-900/30"
    >
      <div className="pointer-events-none absolute -right-10 -top-10 size-40 rounded-full bg-white/10" />
      <div className="pointer-events-none absolute -bottom-16 right-16 size-40 rounded-full bg-white/5" />
      <div className="relative flex items-center gap-2 text-sm text-blue-100">
        Today’s sales
        <button onClick={toggle} aria-label={hidden ? 'Show amounts' : 'Hide amounts'} aria-pressed={hidden} className="rounded-full p-1 hover:bg-white/10">
          {hidden ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      </div>
      <button onClick={toggle} className="relative mt-2 block text-left text-4xl font-bold tracking-tight sm:text-5xl" aria-live="polite">
        {loading ? '…' : error ? 'Unavailable' : mask(naira(total))}
      </button>
      <div className="relative mt-4 flex flex-wrap items-end justify-between gap-4">
        <p className="text-sm text-blue-100">
          {loading || error ? ' ' : (
            <>
              {todays.length} {todays.length === 1 ? 'sale' : 'sales'} · {mask(naira(received))} received
              {owed > 0 && <> · {mask(naira(owed))} owed</>}
            </>
          )}
        </p>
        <Link href="/dashboard/sell" className="flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-50">
          <Zap className="size-4" fill="currentColor" /> Sell
        </Link>
      </div>
    </section>
  )
}
