import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function getApiBase(): string {
  return (
    process.env['AIPP_API_BASE_URL'] ??
    process.env['NEXT_PUBLIC_API_BASE_URL'] ??
    'http://localhost:4010'
  );
}

function getApiToken(): string {
  return process.env['AIPP_API_TOKEN'] ?? 'dev-token-default';
}

function buildUpstreamUrl(req: NextRequest, path: string[]): string {
  const query = req.nextUrl.search;
  const sanitizedBase = getApiBase().replace(/\/+$/, '');
  return `${sanitizedBase}/api/v1/${path.join('/')}${query}`;
}

async function proxy(
  req: NextRequest,
  params: { path: string[] },
): Promise<Response> {
  const session = await getServerSession(authOptions);
  if (!session) {
    return new Response(
      JSON.stringify({ success: false, message: 'Unauthorized' }),
      {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      },
    );
  }

  const upstreamUrl = buildUpstreamUrl(req, params.path);
  const method = req.method.toUpperCase();
  const headers = new Headers();
  headers.set('Authorization', `Bearer ${getApiToken()}`);

  let body: BodyInit | undefined;
  if (method !== 'GET' && method !== 'HEAD') {
    const contentType = req.headers.get('content-type') ?? '';
    if (contentType.includes('multipart/form-data')) {
      body = await req.formData();
    } else if (contentType.includes('application/json')) {
      const json = (await req.json()) as unknown;
      headers.set('Content-Type', 'application/json');
      body = JSON.stringify(json);
    } else if (contentType.length > 0) {
      headers.set('Content-Type', contentType);
      body = await req.text();
    }
  }

  const upstreamResponse = await fetch(upstreamUrl, {
    method,
    headers,
    body,
    cache: 'no-store',
  });

  const responseHeaders = new Headers();
  const responseContentType = upstreamResponse.headers.get('content-type');
  if (responseContentType) {
    responseHeaders.set('Content-Type', responseContentType);
  }

  const data = await upstreamResponse.arrayBuffer();
  return new Response(data, {
    status: upstreamResponse.status,
    headers: responseHeaders,
  });
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> },
): Promise<Response> {
  return proxy(req, await params);
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> },
): Promise<Response> {
  return proxy(req, await params);
}
