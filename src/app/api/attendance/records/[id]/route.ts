import { proxyRequest } from '@/lib/api/proxy'
import { NextRequest } from 'next/server'

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const id = encodeURIComponent((await params).id)
  return proxyRequest(req, `/attendance/records/${id}`, 'PATCH')
}
