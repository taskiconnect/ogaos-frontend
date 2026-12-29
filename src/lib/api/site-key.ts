// The website's own key for the OgaOS server. Sent only from the website's
// server (never from a browser), so the server can tell real website calls
// from someone calling it directly to get round Cloudflare.
export function siteKeyHeaders(): Record<string, string> {
  if (typeof window !== 'undefined') return {}
  const secret = process.env.PROXY_SHARED_SECRET
  return secret && secret.length >= 32 ? { 'x-oga-site': secret } : {}
}

/** fetch() for server-side calls to the OgaOS API, with the site key added. */
export function siteFetch(input: string, init: RequestInit & { next?: { revalidate?: number } } = {}) {
  const headers = new Headers(init.headers)
  for (const [k, v] of Object.entries(siteKeyHeaders())) headers.set(k, v)
  return fetch(input, { ...init, headers })
}
