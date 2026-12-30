import { proxyRequest } from '@/lib/api/proxy'
import { NextRequest } from 'next/server'

// GET /api/admin/accounts/leftovers → logins that belong to no business
export async function GET(req: NextRequest) {
  return proxyRequest(req, '/admin/accounts/leftovers', 'GET')
}
