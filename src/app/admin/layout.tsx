import type { Metadata } from 'next'
import AdminShell from './AdminShell'

// The admin area is private: tell search engines not to list or follow it.
// next.config also sends an X-Robots-Tag header for every /admin address,
// and robots.txt deliberately does not mention /admin at all.
export const metadata: Metadata = {
  title: 'OgaOS',
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <AdminShell>{children}</AdminShell>
}
