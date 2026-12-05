import { proxyRequest } from '@/lib/api/proxy'
import { NextRequest } from 'next/server'

// The proxy forwards the query string (?type=weekly|monthly).
export async function GET(req: NextRequest) {
  return proxyRequest(req, '/reports', 'GET')
}
