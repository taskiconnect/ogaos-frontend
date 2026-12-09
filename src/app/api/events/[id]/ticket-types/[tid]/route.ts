import { proxyRequest } from '@/lib/api/proxy'
import { NextRequest } from 'next/server'

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string; tid: string }> }) {
  const { id, tid } = await params
  return proxyRequest(req, `/events/${encodeURIComponent(id)}/ticket-types/${encodeURIComponent(tid)}`, 'PATCH')
}
