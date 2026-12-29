import { proxyRequest } from '@/lib/api/proxy'
import { NextRequest } from 'next/server'

export async function GET(req: NextRequest) {
  return proxyRequest(req, '/attendance/people', 'GET')
}

export async function POST(req: NextRequest) {
  return proxyRequest(req, '/attendance/people', 'POST')
}
