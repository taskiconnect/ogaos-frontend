import { proxyRequest } from '@/lib/api/proxy'
import { NextRequest } from 'next/server'

export async function PUT(req: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params
  return proxyRequest(req, `/admin/catalog/plans/${encodeURIComponent(code)}/entitlements`, 'PUT')
}
