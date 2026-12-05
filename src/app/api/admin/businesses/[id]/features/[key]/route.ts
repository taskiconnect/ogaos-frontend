import { proxyRequest } from '@/lib/api/proxy'
import { NextRequest } from 'next/server'

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string; key: string }> }) {
  const { id, key } = await params
  return proxyRequest(req, `/admin/businesses/${id}/features/${encodeURIComponent(key)}`, 'PATCH')
}
