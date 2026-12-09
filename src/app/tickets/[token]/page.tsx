import { BuyerTicketsPage } from '@/features/events/BuyerTicketsPage'
import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Your tickets · OgaOS', robots: { index: false }, referrer: 'no-referrer' }

export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  return <BuyerTicketsPage token={token} />
}
