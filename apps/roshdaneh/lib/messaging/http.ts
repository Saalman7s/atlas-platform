import { NextResponse } from 'next/server'
import { ZodError } from 'zod'
import { ChatError } from './access'
import { governanceResponse } from '@/lib/governance/errors'

export const json = (data: unknown, status = 200) => NextResponse.json(data, {
  status, headers: { 'Cache-Control': 'private, no-store', ...(status === 429 ? { 'Retry-After': '60' } : {}) },
})

export async function handle(req: Request, run: () => Promise<Response>) {
  try {
    const origin = req.headers.get('origin')
    if (req.method !== 'GET' && (req.headers.get('sec-fetch-site') === 'cross-site' ||
      (origin && origin !== new URL(process.env.NEXTAUTH_URL || req.url).origin))) throw new ChatError(403)
    if (Number(req.headers.get('content-length')) > 32768) throw new ChatError(413)
    return await run()
  } catch (e) {
    const denied = governanceResponse(e)
    if (denied) { denied.headers.set('Cache-Control', 'private, no-store'); return denied }
    const code = e instanceof ChatError ? e.status : e instanceof ZodError || e instanceof SyntaxError ? 400 : 503
    if (code === 503) console.error('[messaging] request failed', e instanceof Error ? e.name : 'unknown')
    const error = code === 429 ? 'کمی صبر کنید و دوباره تلاش کنید.' : code === 409 ? 'درخواست با وضعیت فعلی سازگار نیست.' :
      code === 503 ? 'ارتباط برقرار نشد. دوباره تلاش کنید.' : code === 400 ? 'درخواست معتبر نیست.' : 'دسترسی به این گفت‌وگو امکان‌پذیر نیست.'
    return json({ error }, code)
  }
}
