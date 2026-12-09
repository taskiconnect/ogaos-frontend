import { NextRequest } from 'next/server'
import { proxyRequest } from '@/lib/api/proxy'

type Params = Promise<{ id: string }>

export async function PUT(req: NextRequest, { params }: { params: Params }) {
  const { id } = await params
  return proxyRequest(req, `/admin/email-templates/${encodeURIComponent(id)}`, 'PUT')
}
export async function DELETE(req: NextRequest, { params }: { params: Params }) {
  const { id } = await params
  return proxyRequest(req, `/admin/email-templates/${encodeURIComponent(id)}`, 'DELETE')
}
