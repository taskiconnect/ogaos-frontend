/**
 * Where to go after signing in. Only paths inside the user dashboard are
 * allowed, so a crafted link cannot send people to another site.
 */
export function safeNext(raw: string | null | undefined): string | null {
  if (!raw) return null
  let value = raw
  try {
    value = decodeURIComponent(raw)
  } catch {
    return null
  }
  if (!value.startsWith('/dashboard') || value.startsWith('//') || value.includes('\\')) return null
  return value
}

export function readNext(): string | null {
  if (typeof window === 'undefined') return null
  return safeNext(new URLSearchParams(window.location.search).get('next'))
}

/** Login link that returns to the subscription page with a package picked. */
export function loginForPlan(code: string) {
  return `/auth/login?next=${encodeURIComponent(`/dashboard/subscription?plan=${code}`)}`
}
