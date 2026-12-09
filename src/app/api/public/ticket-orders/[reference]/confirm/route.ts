import { proxyRequest } from '@/lib/api/proxy'
import { NextRequest } from 'next/server'

export async function POST(req: NextRequest, { params }: { params: Promise<{ reference: string }> }) {
  const { reference } = await params
  return proxyRequest(req, `/public/ticket-orders/${encodeURIComponent(reference)}/confirm`, 'POST')
}
