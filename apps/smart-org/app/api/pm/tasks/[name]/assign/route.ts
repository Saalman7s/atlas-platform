// app/api/pm/tasks/[name]/assign — واگذاری (POST) و لغو واگذاری (DELETE).
//
// سمت ERPNext این یک فیلد روی Task نیست، یک سند `ToDo` است
// (`frappe.desk.form.assign_to.{add,remove}`) — تفاوت آرایه/رشته‌ی آن دو در
// `lib/pm/tasks.ts` کد و کامنت شده است.
//
// ⚠️ DELETE ایمیل را از **query** می‌خواند نه body: بدنه‌ی DELETE در fetch ی
// مرورگر همه‌جا مطمئن نیست. body هم اگر آمد پذیرفته می‌شود (سازگاری رو به جلو).
import { NextRequest, NextResponse } from 'next/server'
import { pmErrorResponse, requirePmContext } from '@/lib/pm/guard'
import { assignTask, unassignTask } from '@/lib/pm/tasks'

export const dynamic = 'force-dynamic'

/** ایمیل ERPNext — شکل، نه وجود؛ وجودش را `lib/pm/tasks.ts` روی `ErpUserLink` می‌سنجد. */
function erpUserOf(v: unknown): string | null {
  if (typeof v !== 'string') return null
  // بی `toLowerCase()`: مقدار باید **عیناً** با `ErpUserLink.erpUser` و `_assign`
  // بخواند؛ نرمال‌سازی این‌جا یعنی واگذاری ی ساکت‌شکسته روی ایمیل غیرکوچک.
  const s = v.trim()
  if (s.length === 0 || s.length > 140) return null
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s) ? s : null
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ name: string }> }) {
  try {
    const ctx = await requirePmContext()
    const { name } = await params

    let body: unknown
    try {
      body = await req.json()
    } catch {
      return NextResponse.json({ success: false, error: 'داده نامعتبر' }, { status: 422 })
    }

    const erpUser = erpUserOf((body as Record<string, unknown> | null)?.['erpUser'])
    if (!erpUser) {
      return NextResponse.json({ success: false, error: 'کاربر مقصد نامعتبر است' }, { status: 422 })
    }

    const task = await assignTask(ctx, decodeURIComponent(name), erpUser)
    return NextResponse.json({ success: true, data: task })
  } catch (e) {
    return pmErrorResponse(e)
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ name: string }> }) {
  try {
    const ctx = await requirePmContext()
    const { name } = await params

    const { searchParams } = new URL(req.url)
    let raw: unknown = searchParams.get('erpUser')
    if (raw === null) {
      try {
        raw = ((await req.json()) as Record<string, unknown> | null)?.['erpUser']
      } catch {
        raw = null
      }
    }

    const erpUser = erpUserOf(raw)
    if (!erpUser) {
      return NextResponse.json({ success: false, error: 'کاربر مقصد نامعتبر است' }, { status: 422 })
    }

    const task = await unassignTask(ctx, decodeURIComponent(name), erpUser)
    return NextResponse.json({ success: true, data: task })
  } catch (e) {
    return pmErrorResponse(e)
  }
}
