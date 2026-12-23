import type { Metadata } from 'next'
import { SetupPage } from '@/features/affiliate/AuthPages'

export const metadata: Metadata = {
  title: 'Set up your affiliate account | OgaOS',
  robots: { index: false, follow: false },
  // The link carries a one-time code; never send it to other sites.
  referrer: 'no-referrer',
}

export default function Page() {
  return <SetupPage />
}
