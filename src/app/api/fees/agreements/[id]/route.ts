import { proxyRequest } from '@/lib/api/proxy'
import { NextRequest } from 'next/server'

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const id = encodeURIComponent((await params).id)
  return proxyRequest(req, `/fees/agreements/${id}`, 'GET')
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const id = encodeURIComponent((await params).id)
  return proxyRequest(req, `/fees/agreements/${id}`, 'PATCH')
}
