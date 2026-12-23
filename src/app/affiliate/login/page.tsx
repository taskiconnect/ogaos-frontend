import type { Metadata } from 'next'
import { LoginPage } from '@/features/affiliate/AuthPages'

export const metadata: Metadata = { title: 'Affiliate sign in | OgaOS', robots: { index: false, follow: false } }

export default function Page() {
  return <LoginPage />
}
