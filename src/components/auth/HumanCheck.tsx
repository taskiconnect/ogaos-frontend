'use client'
import Script from 'next/script'
import { useEffect, useRef, useState } from 'react'

// Cloudflare Turnstile: the free "Verify you are human" check that stops
// sign-up bots. Most people pass without clicking anything. It shows only
// when NEXT_PUBLIC_TURNSTILE_SITE_KEY is set.
export const HUMAN_CHECK_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? ''

type TurnstileApi = {
  render: (el: HTMLElement, opts: Record<string, unknown>) => string
  reset: (id?: string) => void
  remove: (id: string) => void
}
declare global {
  interface Window {
    turnstile?: TurnstileApi
  }
}

export function HumanCheck({ onToken, resetKey }: { onToken: (token: string) => void; resetKey?: number }) {
  const box = useRef<HTMLDivElement>(null)
  const widget = useRef<string | null>(null)
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (!HUMAN_CHECK_SITE_KEY || !ready || !box.current || !window.turnstile || widget.current) return
    const dark = document.documentElement.classList.contains('dark')
    widget.current = window.turnstile.render(box.current, {
      sitekey: HUMAN_CHECK_SITE_KEY,
      action: 'signup',
      theme: dark ? 'dark' : 'light',
      size: 'flexible',
      callback: (t: string) => {
        setFailed(false)
        onToken(t)
      },
      'expired-callback': () => onToken(''),
      'error-callback': () => {
        setFailed(true)
        onToken('')
      },
    })
    return () => {
      if (widget.current) window.turnstile?.remove(widget.current)
      widget.current = null
    }
  }, [ready, onToken])

  // A token can be used once: get a fresh one after a failed sign-up.
  useEffect(() => {
    if (resetKey && widget.current) {
      onToken('')
      window.turnstile?.reset(widget.current)
    }
  }, [resetKey, onToken])

  if (!HUMAN_CHECK_SITE_KEY) return null
  return (
    <div className="space-y-1">
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        strategy="afterInteractive"
        onReady={() => setReady(true)}
      />
      <div ref={box} className="min-h-[65px]" />
      {failed && <p className="text-xs text-red-400">The human check could not load. Refresh the page and try again.</p>}
    </div>
  )
}
