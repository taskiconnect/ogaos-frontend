import { publicSite } from './public-pages'

// The public address of the website, used for robots.txt and the sitemap.
// It matches the canonical address the public pages already declare.
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || publicSite.origin).replace(/\/+$/, '')
