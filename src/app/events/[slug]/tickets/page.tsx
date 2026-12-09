import { PaymentReturnPage } from '@/features/events/BuyerTicketsPage'
import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Your tickets · OgaOS', robots: { index: false } }

type Param = string | string[] | undefined
type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ reference?: Param; trxref?: Param }> }

// Paystack adds ?trxref=…&reference=… to the return address. Older links
// already had ?reference=…, so the value can repeat or carry a second "?".
function pickReference(...values: Param[]): string {
  for (const v of values.flatMap((x) => (Array.isArray(x) ? x : x ? [x] : []))) {
    const ref = v.split('?')[0].trim()
    if (/^TKT_[A-Z0-9]{8,32}$/.test(ref)) return ref
  }
  return ''
}

export default async function Page({ params, searchParams }: Props) {
  const { slug } = await params
  const sp = await searchParams
  return <PaymentReturnPage slug={slug} reference={pickReference(sp.reference, sp.trxref)} />
}
