import { proxyRequest } from '@/lib/api/proxy'
import { NextRequest } from 'next/server'

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const id = encodeURIComponent((await params).id)
  return proxyRequest(req, `/attendance/people/${id}/pin`, 'PUT')
}
