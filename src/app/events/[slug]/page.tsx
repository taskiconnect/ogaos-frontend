import EventPage from '@/features/events/EventPage'
import type { Metadata } from 'next'
import { siteFetch } from '@/lib/api/site-key'

const API_BASE = (process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? 'http://127.0.0.1:8080/api/v1').replace(/\/+$/, '')

type Props = { params: Promise<{ slug: string }> }

// A rich preview when the link is shared on WhatsApp or social media.
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  try {
    const res = await siteFetch(`${API_BASE}/public/events/${encodeURIComponent(slug)}`, { next: { revalidate: 120 } })
    const ev = (await res.json())?.data
    if (!res.ok || !ev) return { title: 'Event tickets · OgaOS' }
    const when = new Date(ev.starts_at).toLocaleString('en-NG', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Lagos' })
    const description = `${when} · ${ev.venue}. Tickets by ${ev.business_name}.`
    return {
      title: `${ev.title} · Tickets`,
      description,
      openGraph: { title: ev.title, description, images: ev.business_logo ? [ev.business_logo] : undefined },
    }
  } catch {
    return { title: 'Event tickets · OgaOS' }
  }
}

export default async function Page({ params }: Props) {
  const { slug } = await params
  return <EventPage slug={slug} />
}
