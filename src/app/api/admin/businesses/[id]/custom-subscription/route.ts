import { proxyRequest } from '@/lib/api/proxy'
import { NextRequest } from 'next/server'

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return proxyRequest(req, `/admin/businesses/${id}/custom-subscription`, 'PUT')
}
