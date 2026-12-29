import { proxyRequest } from '@/lib/api/proxy'
import { NextRequest } from 'next/server'

export async function GET(req: NextRequest) {
  return proxyRequest(req, '/attendance/register/settings', 'GET')
}

export async function PUT(req: NextRequest) {
  return proxyRequest(req, '/attendance/register/settings', 'PUT')
}
