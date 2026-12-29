'use client'

import { useEffect, useState } from 'react'

/**
 * Countdown for a sign-in that has to wait (the server answered 429 with
 * retry_after_seconds). start(seconds) begins it; remaining is 0 when free.
 */
export function useWaitCountdown() {
  const [until, setUntil] = useState(0)
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    if (until <= Date.now()) return
    const timer = setInterval(() => {
      const t = Date.now()
      setNow(t)
      if (t >= until) clearInterval(timer)
    }, 1000)
    return () => clearInterval(timer)
  }, [until])

  const remaining = Math.max(0, Math.ceil((until - now) / 1000))
  return {
    remaining,
    start: (seconds: number) => {
      const t = Date.now()
      setNow(t)
      setUntil(t + seconds * 1000)
    },
  }
}

/** "4:59", or "2 h 14 min" for long waits. */
export function formatWait(seconds: number): string {
  if (seconds >= 3600) {
    const h = Math.floor(seconds / 3600)
    const m = Math.ceil((seconds % 3600) / 60)
    return m ? `${h} h ${m} min` : `${h} h`
  }
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${m}:${s.toString().padStart(2, '0')}`
}

/** Seconds to wait from a failed sign-in, if the server asked for a wait. */
export function waitSecondsFrom(err: unknown): number {
  const data = (err as { response?: { data?: { retry_after_seconds?: unknown } } })?.response?.data
  const n = Number(data?.retry_after_seconds)
  return Number.isFinite(n) && n > 0 ? Math.ceil(n) : 0
}
