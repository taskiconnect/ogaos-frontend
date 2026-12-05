import type { Metadata } from 'next'

// Public information only. Confirm the legal operator before publishing policies.
export const publicSite = {
  origin: 'https://www.ogaos.com',
  supportEmail: 'support@ogaos.com',
  legalOperator: 'OgaOS',
}

export function publicMetadata(title: string, description: string, path: string): Metadata {
  const url = `${publicSite.origin}${path}`
  return {
    title: `${title} | OgaOS`, description,
    alternates: { canonical: url },
    openGraph: { title: `${title} | OgaOS`, description, url, siteName: 'OgaOS', type: 'website' },
    twitter: { card: 'summary', title: `${title} | OgaOS`, description },
  }
}
