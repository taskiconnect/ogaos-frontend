import { proxyRequest } from '@/lib/api/proxy'
import { NextRequest } from 'next/server'

export async function POST(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  return proxyRequest(req, `/public/events/${encodeURIComponent(slug)}/orders`, 'POST')
}
