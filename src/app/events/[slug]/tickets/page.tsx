import { PaymentReturnPage } from '@/features/events/BuyerTicketsPage'
import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Your tickets · OgaOS', robots: { index: false } }

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ reference?: string; trxref?: string }> }

export default async function Page({ params, searchParams }: Props) {
  const { slug } = await params
  const sp = await searchParams
  return <PaymentReturnPage slug={slug} reference={sp.reference ?? sp.trxref ?? ''} />
}
