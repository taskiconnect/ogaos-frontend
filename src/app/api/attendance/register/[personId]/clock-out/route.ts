import { proxyRequest } from '@/lib/api/proxy'
import { NextRequest } from 'next/server'

export async function POST(req: NextRequest, { params }: { params: Promise<{ personId: string }> }) {
  const id = encodeURIComponent((await params).personId)
  return proxyRequest(req, `/attendance/register/${id}/clock-out`, 'POST')
}
