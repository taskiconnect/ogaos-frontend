import type { Metadata } from 'next'
import { ForgotPage } from '@/features/affiliate/AuthPages'

export const metadata: Metadata = { title: 'Reset affiliate password | OgaOS', robots: { index: false, follow: false } }

export default function Page() {
  return <ForgotPage />
}
