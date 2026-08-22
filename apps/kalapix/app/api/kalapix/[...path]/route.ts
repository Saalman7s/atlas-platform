import { NextRequest } from 'next/server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

function getApiBase(): string {
  return (
    process.env['KALAPIX_API_BASE_URL'] ??
    process.env['NEXT_PUBLIC_KALAPIX_API_BASE_URL'] ??
    'http://localhost:4020'
  )
}

function buildUpstreamUrl(req: NextRequest, path: string[]): string {
  const query = req.nextUrl.search
  const sanitizedBase = getApiBase().replace(/\/+$/, '')
  return `${sanitizedBase}/api/v1/${path.join('/')}${query}`
}

async function proxy(req: NextRequest, params: { path: string[] }): Promise<Response> {
  const upstreamUrl = buildUpstreamUrl(req, params.path)

  const upstreamResponse = await fetch(upstreamUrl, {
    method: 'GET',
    cache: 'no-store',
  })

  const responseHeaders = new Headers()
  const responseContentType = upstreamResponse.headers.get('content-type')
  if (responseContentType) {
    responseHeaders.set('Content-Type', responseContentType)
  }

  const data = await upstreamResponse.arrayBuffer()
  return new Response(data, {
    status: upstreamResponse.status,
    headers: responseHeaders,
  })
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> },
): Promise<Response> {
  return proxy(req, await params)
}
