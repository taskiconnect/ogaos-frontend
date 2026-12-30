import { proxyRequest } from '@/lib/api/proxy'
import { NextRequest } from 'next/server'

// POST /api/admin/accounts/leftovers/remove → delete chosen leftover logins
export async function POST(req: NextRequest) {
  return proxyRequest(req, '/admin/accounts/leftovers/remove', 'POST')
}
