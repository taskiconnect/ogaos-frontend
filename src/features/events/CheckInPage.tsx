'use client'
import { asApiError } from '@/lib/api/errors'
import { checkInTicket, getEvent, type CheckInResult } from '@/lib/api/events'
import { useQuery } from '@tanstack/react-query'
import { Camera, CameraOff, CheckCircle2, Loader2, XCircle } from 'lucide-react'
import Link from 'next/link'
import { useCallback, useEffect, useRef, useState } from 'react'

/** At the door: scan each ticket's QR code (or type the code). Green = admit. */
export function CheckInPage({ id }: { id: string }) {
  const ev = useQuery({ queryKey: ['events', id], queryFn: () => getEvent(id) })
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const controlsRef = useRef<{ stop: () => void } | null>(null)
  const busyRef = useRef(false)
  const lastRef = useRef({ code: '', at: 0 })
  const [camera, setCamera] = useState<'off' | 'starting' | 'on' | 'error'>('off')
  const [result, setResult] = useState<CheckInResult | null>(null)
  const [manual, setManual] = useState('')
  const [busy, setBusy] = useState(false)
  const [admitted, setAdmitted] = useState(0)

  const check = useCallback(
    async (raw: string) => {
      const code = raw.trim()
      if (!code || busyRef.current) return
      const now = Date.now()
      // the camera sees the same code many times a second; check it once
      if (lastRef.current.code === code && now - lastRef.current.at < 4000) return
      lastRef.current = { code, at: now }
      busyRef.current = true
      setBusy(true)
      try {
        const r = await checkInTicket(id, code)
        setResult(r)
        if (r.result === 'admitted') {
          setAdmitted((n) => n + 1)
          void ev.refetch()
        }
        if (navigator.vibrate) navigator.vibrate(r.result === 'admitted' ? 80 : [60, 60, 60])
      } catch (e) {
        setResult({ result: 'not_found', code, message: asApiError(e).message })
      } finally {
        busyRef.current = false
        setBusy(false)
      }
    },
    [id, ev],
  )

  const stop = useCallback(() => {
    controlsRef.current?.stop()
    controlsRef.current = null
    setCamera('off')
  }, [])

  const start = useCallback(async () => {
    setCamera('starting')
    try {
      const { BrowserQRCodeReader } = await import('@zxing/browser')
      const reader = new BrowserQRCodeReader(undefined, { delayBetweenScanAttempts: 150 })
      controlsRef.current = await reader.decodeFromConstraints({ video: { facingMode: 'environment' } }, videoRef.current!, (res) => {
        if (res) void check(res.getText())
      })
      setCamera('on')
    } catch {
      setCamera('error')
    }
  }, [check])

  useEffect(() => () => controlsRef.current?.stop(), [])

  const good = result?.result === 'admitted'
  return (
    <main className="mx-auto max-w-xl space-y-5 p-5 pb-28 sm:p-8">
      <header>
        <Link href={`/dashboard/events/${id}`} className="text-sm text-muted-foreground hover:text-foreground">
          ← {ev.data?.title ?? 'Event'}
        </Link>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">Check in tickets</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {ev.data ? `${ev.data.checked_in} of ${ev.data.tickets_sold} tickets checked in` : ''}
          {admitted > 0 && ` · ${admitted} on this phone`}
        </p>
      </header>

      <div className="relative aspect-square overflow-hidden rounded-3xl bg-black">
        <video ref={videoRef} className="size-full object-cover" muted playsInline />
        {camera !== 'on' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center text-white">
            {camera === 'error' ? (
              <p className="text-sm">The camera could not start. Allow camera access in your browser, or type the ticket code below.</p>
            ) : (
              <button onClick={start} disabled={camera === 'starting'} className="flex items-center gap-2 rounded-2xl bg-blue-600 px-6 py-4 text-base font-semibold disabled:opacity-60">
                {camera === 'starting' ? <Loader2 className="size-5 animate-spin" /> : <Camera className="size-5" />} Start scanning
              </button>
            )}
          </div>
        )}
        {camera === 'on' && <div aria-hidden className="pointer-events-none absolute inset-[18%] rounded-3xl border-4 border-white/80" />}
      </div>
      {camera === 'on' && (
        <button onClick={stop} className="flex items-center gap-2 text-sm text-muted-foreground">
          <CameraOff className="size-4" /> Stop camera
        </button>
      )}

      <div aria-live="assertive">
        {busy && !result && <p className="text-center text-sm text-muted-foreground">Checking…</p>}
        {result && (
          <section className={`rounded-3xl p-6 text-center ${good ? 'bg-emerald-600 text-white' : 'bg-red-600 text-white'}`}>
            {good ? <CheckCircle2 className="mx-auto size-14" /> : <XCircle className="mx-auto size-14" />}
            <p className="mt-3 text-2xl font-bold">{good ? 'ADMIT' : 'DO NOT ADMIT'}</p>
            <p className="mt-1 text-sm opacity-90">{result.message}</p>
            {result.holder_name && (
              <p className="mt-3 text-lg font-semibold">
                {result.holder_name} · {result.type_name}
                {result.of && result.of > 1 ? ` · ${result.seq} of ${result.of}` : ''}
              </p>
            )}
            {result.holder_name && ((result.includes ?? []).length > 0 || (result.extras ?? []).length > 0) && (
              <div className="mx-auto mt-3 max-w-sm rounded-2xl bg-white/15 p-3 text-left text-sm">
                {(result.includes ?? []).length > 0 && (
                  <p>
                    <span className="opacity-80">Ticket includes:</span> <strong>{result.includes!.join(', ')}</strong>
                  </p>
                )}
                {(result.extras ?? []).length > 0 && (
                  <p className="mt-1">
                    <span className="opacity-80">Order:</span> <strong>{result.extras!.join(', ')}</strong>
                  </p>
                )}
              </div>
            )}
            <p className="mt-1 font-mono text-sm opacity-80">{result.code}</p>
          </section>
        )}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault()
          lastRef.current = { code: '', at: 0 }
          void check(manual)
          setManual('')
        }}
        className="flex gap-2"
      >
        <label className="sr-only" htmlFor="code">
          Ticket code
        </label>
        <input
          id="code"
          value={manual}
          onChange={(e) => setManual(e.target.value)}
          placeholder="Type a ticket code, e.g. OGA-7KQ4-M2XD"
          autoCapitalize="characters"
          className="h-12 flex-1 rounded-xl border border-border bg-background px-3 font-mono uppercase outline-none focus:border-blue-500"
        />
        <button disabled={!manual.trim() || busy} className="rounded-xl bg-blue-600 px-5 font-semibold text-white disabled:opacity-40">
          Check
        </button>
      </form>
    </main>
  )
}
