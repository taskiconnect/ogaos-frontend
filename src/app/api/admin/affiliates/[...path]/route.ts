import { NextRequest, NextResponse } from 'next/server'
import { proxyRequest } from '@/lib/api/proxy'

type Params = Promise<{ path: string[] }>
const SAFE = /^[a-z0-9-]+$/

async function forward(req: NextRequest, params: Params, method: 'GET' | 'POST' | 'PUT' | 'PATCH') {
  const { path } = await params
  if (!path.length || path.length > 4 || !path.every((p) => SAFE.test(p)))
    return NextResponse.json({ success: false, message: 'Not found' }, { status: 404 })
  return proxyRequest(req, `/admin/affiliates/${path.join('/')}`, method)
}

export async function GET(req: NextRequest, { params }: { params: Params }) { return forward(req, params, 'GET') }
export async function POST(req: NextRequest, { params }: { params: Params }) { return forward(req, params, 'POST') }
export async function PUT(req: NextRequest, { params }: { params: Params }) { return forward(req, params, 'PUT') }
export async function PATCH(req: NextRequest, { params }: { params: Params }) { return forward(req, params, 'PATCH') }
