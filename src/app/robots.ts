import type { MetadataRoute } from 'next'
import { SITE_URL } from '@/lib/site-url'

// Private areas are kept out of search with noindex headers rather than
// listed here, because robots.txt is public and would point people to them.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/api/', '/dashboard/'] }],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  }
}
