import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';

const PMA_BASE = process.env.PHPMYADMIN_URL ?? 'http://aatilis-phpmyadmin:80';
const IS_HTTPS = process.env.NEXTAUTH_URL?.startsWith('https://') ?? process.env.NODE_ENV === 'production';

const SKIP_HEADERS = new Set([
  'x-frame-options',
  'content-security-policy',
  'x-content-security-policy',
  'x-webkit-csp',
  'transfer-encoding',
  'content-encoding',
  'connection',
  'keep-alive',
]);

type Ctx = { params: Promise<{ path: string[] }> };

async function proxyRequest(req: NextRequest, ctx: Ctx): Promise<NextResponse> {
  try {
    return await doProxyRequest(req, ctx);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json(
      { error: `اتصال به phpMyAdmin برقرار نشد: ${message}` },
      { status: 502 },
    );
  }
}

async function doProxyRequest(req: NextRequest, ctx: Ctx): Promise<NextResponse> {
  const { path } = await ctx.params;
  const pathStr = '/' + (path ?? []).join('/');
  const search = req.nextUrl.search ?? '';
  const targetUrl = `${PMA_BASE}${pathStr}${search}`;

  // phpMyAdmin خودش session-based auth دارد — هر request بدون session معتبر login page را نشان می‌دهد
  // امنیت از طریق phpMyAdmin session کنترل می‌شود، نه proxy token

  const reqHeaders = new Headers();
  for (const [k, v] of req.headers.entries()) {
    const lower = k.toLowerCase();
    if (['host', 'connection', 'keep-alive', 'content-length'].includes(lower)) continue;
    if (lower === 'accept-encoding') continue; // از gzip جلوگیری می‌کنیم تا proxy بتواند body را پردازش کند
    reqHeaders.set(k, v);
  }
  reqHeaders.set('host', new URL(PMA_BASE).host);
  reqHeaders.set('accept-encoding', 'identity');

  let body: BodyInit | null = null;
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    body = await req.arrayBuffer();
  }

  const upstream = await fetch(targetUrl, {
    method: req.method,
    headers: reqHeaders,
    body,
    redirect: 'manual',
  });

  const resHeaders = new Headers();
  for (const [k, v] of upstream.headers.entries()) {
    const lower = k.toLowerCase();
    if (SKIP_HEADERS.has(lower)) continue;
    if (lower === 'location') {
      const loc = v.startsWith('http')
        ? v.replace(PMA_BASE, '/api/db-manager')
        : v.startsWith('/')
          ? '/api/db-manager' + v
          : '/api/db-manager/' + v;
      resHeaders.set('location', loc);
      continue;
    }
    if (lower === 'set-cookie') {
      // Path را / نگه می‌داریم تا cookie در همه درخواست‌های proxy ارسال شود
      let adjusted = v
        .replace(/;\s*SameSite=Strict/gi, '; SameSite=Lax')
        .replace(/;\s*Path=\/[^;]*/i, '; Path=/');
      // در HTTP dev باید Secure حذف بشه
      if (!IS_HTTPS) adjusted = adjusted.replace(/;\s*Secure/gi, '');
      resHeaders.append('set-cookie', adjusted);
      continue;
    }
    resHeaders.set(k, v);
  }

  const upstreamBody = await upstream.arrayBuffer();
  const contentType = upstream.headers.get('content-type') ?? '';

  if (contentType.includes('text/html')) {
    let html = Buffer.from(upstreamBody).toString('utf-8');
    // تزریق <base> tag برای resolve شدن خودکار همه relative URL ها توسط مرورگر
    html = html
      .replace('<head>', '<head><base href="/api/db-manager/">');
    // حذف cfs-style (html{display:none}) که توسط cross_framing_protection.js پاک می‌شد
    // وقتی AllowThirdPartyFraming=true است، آن فایل JS include نمی‌شود
    // اما style tag همچنان وجود دارد و باعث صفحه سفید در iframe می‌شود
    html = html.replace(/<style\s+id="cfs-style"[^>]*>[\s\S]*?<\/style>/i, '');
    resHeaders.set('content-type', 'text/html; charset=utf-8');
    return new NextResponse(html, { status: upstream.status, headers: resHeaders });
  }

  return new NextResponse(upstreamBody, { status: upstream.status, headers: resHeaders });
}

export const GET     = proxyRequest;
export const POST    = proxyRequest;
export const PUT     = proxyRequest;
export const PATCH   = proxyRequest;
export const DELETE  = proxyRequest;
export const HEAD    = proxyRequest;
export const OPTIONS = proxyRequest;
