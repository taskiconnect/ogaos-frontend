import { proxyRequest } from '@/lib/api/proxy'
import { NextRequest } from 'next/server'

// The proxy forwards the query string (range, year, month, store_id).
export async function GET(req: NextRequest) {
  return proxyRequest(req, '/insights/overview', 'GET')
}
