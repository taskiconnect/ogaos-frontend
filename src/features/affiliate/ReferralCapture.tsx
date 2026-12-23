'use client'
import { useEffect } from 'react'
import { recordClick, rememberReferral } from '@/lib/api/affiliate'

/**
 * Remembers an affiliate code from a link such as ogaos.com/?ref=TUNDE47,
 * counts the visit once per browser, and removes ?ref from the address bar.
 */
export function ReferralCapture() {
  useEffect(() => {
    const url = new URL(window.location.href)
    const ref = url.searchParams.get('ref')
    if (!ref) return
    if (rememberReferral(ref)) recordClick(ref.trim().toUpperCase()).catch(() => {})
    url.searchParams.delete('ref')
    window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash)
  }, [])
  return null
}
