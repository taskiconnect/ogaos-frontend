/**
 * A link that someone typed (a business website, a video, a redirect after
 * purchase) is only made clickable if it is an ordinary http(s) web address.
 * Anything else (javascript:, data:, file:, relative paths) gives undefined,
 * so the caller can show plain text or nothing instead.
 */
export function safeHttpUrl(raw: string | null | undefined): string | undefined {
  const value = (raw ?? '').trim()
  if (!value) return undefined
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(value) ? value : `https://${value}`
  try {
    const url = new URL(withScheme)
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return undefined
    if (!url.hostname.includes('.') || url.username || url.password) return undefined
    return url.toString()
  } catch {
    return undefined
  }
}
