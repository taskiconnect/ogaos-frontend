import { proxyRequest } from '@/lib/api/proxy'
import { NextRequest } from 'next/server'

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ key: string }> }) {
  const { key } = await params
  return proxyRequest(req, `/admin/catalog/features/${encodeURIComponent(key)}`, 'PATCH')
}
