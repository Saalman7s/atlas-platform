import { getServerSession } from 'next-auth'
import { NextResponse } from 'next/server'
import { authOptions } from '@/bonyad/lib/auth'
import { readFormDataWithLimit, RequestBodyTooLargeError } from '@/bonyad/lib/form-data'
import { submitCardToCardPayment } from '@/bonyad/lib/payments/card-to-card'
import { fileError } from '@/lib/storage'
import { InvalidImage, maxForm } from '@/lib/storage/images'

export const runtime = 'nodejs'

export async function POST(request: Request) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return NextResponse.json({ error: 'برای ثبت فیش واریزی وارد حساب شوید.' }, { status: 401 })
  const contentLength = Number(request.headers.get('content-length'))
  if (Number.isFinite(contentLength) && contentLength > maxForm) {
    return NextResponse.json({ error: 'حجم فرم یا فیش بیش از حد مجاز است (حداکثر ۵ مگابایت).' }, { status: 413 })
  }
  let form: FormData | null = null
  try {
    form = await readFormDataWithLimit(request, maxForm)
  } catch (error) {
    if (error instanceof RequestBodyTooLargeError) return NextResponse.json({ error: 'حجم فرم یا فیش بیش از حد مجاز است (حداکثر ۵ مگابایت).' }, { status: 413 })
  }
  if (!form) return NextResponse.json({ error: 'فرم درخواست قابل خواندن نیست.' }, { status: 400 })
  const programId = form.get('programId')
  const cardAccountId = form.get('cardAccountId')
  const file = form.get('receipt')
  if (typeof programId !== 'string' || !programId || programId.length > 100) {
    return NextResponse.json({ error: 'شناسهٔ برنامه معتبر نیست.' }, { status: 422 })
  }
  if (typeof cardAccountId !== 'string' || !cardAccountId || cardAccountId.length > 100) {
    return NextResponse.json({ error: 'کارت مقصد را انتخاب کنید.' }, { status: 422 })
  }
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: 'تصویر یا فایل فیش واریزی را انتخاب کنید.' }, { status: 422 })
  }
  if (file.size > 5 * 1024 * 1024) return NextResponse.json({ error: 'حجم فیش حداکثر ۵ مگابایت است.' }, { status: 413 })
  const text = (key: string, max: number) => {
    const value = form?.get(key)
    return typeof value === 'string' ? value.trim().slice(0, max) : ''
  }
  try {
    const result = await submitCardToCardPayment({
      userId: session.user.id,
      programId,
      cardAccountId,
      payerName: text('payerName', 100) || null,
      cardTransferRef: text('cardTransferRef', 80) || null,
      userNote: text('note', 500) || null,
      receipt: {
        buffer: Buffer.from(await file.arrayBuffer()),
        mime: file.type,
        size: file.size,
        originalName: file.name || 'receipt',
      },
    })
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status })
    return NextResponse.json({ payment: { id: result.paymentId, status: result.status } }, { status: 201 })
  } catch (error) {
    if (error instanceof InvalidImage || (error instanceof Error && error.name === 'StorageUnavailable')) return fileError(error)
    console.error('[itekaf][card-to-card] submit failed', error instanceof Error ? error.name : 'unknown')
    return NextResponse.json({ error: 'ثبت فیش واریزی انجام نشد؛ دوباره تلاش کنید.' }, { status: 500 })
  }
}
