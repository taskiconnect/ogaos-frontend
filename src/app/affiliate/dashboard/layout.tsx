import type { Metadata } from 'next'
import { AffiliateShell } from '@/features/affiliate/Dashboard'

export const metadata: Metadata = { title: 'Affiliate dashboard | OgaOS', robots: { index: false, follow: false } }

export default function Layout({ children }: { children: React.ReactNode }) {
  return <AffiliateShell>{children}</AffiliateShell>
}
