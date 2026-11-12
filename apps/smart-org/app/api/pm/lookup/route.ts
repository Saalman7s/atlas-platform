// app/api/pm/lookup — جستجوی ERP برای کامبوباکس‌های فرم‌ها (کارت ۱۴).
//
// GET /api/pm/lookup?doctype=<key>&q=<text>&project=<optional>
// قرارداد پاسخ: { success: true, data: { items } } / { success: false, error }
import { NextRequest, NextResponse } from 'next/server'
import { pmErrorResponse, requirePmContext } from '@/lib/pm/guard'
import {
  lookup,
  LookupForbiddenError,
  LookupMissingParamError,
  LookupUnknownKeyError,
} from '@/lib/pm/lookup'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  try {
    const ctx = await requirePmContext()
    const { searchParams } = new URL(req.url)

    const doctype = (searchParams.get('doctype') ?? '').trim()
    const q = (searchParams.get('q') ?? '').trim()
    const project = (searchParams.get('project') ?? '').trim() || undefined

    if (!doctype) {
      return NextResponse.json(
        { success: false, error: 'پارامتر doctype الزامی است.' },
        { status: 400 },
      )
    }

    const items = await lookup(ctx, doctype, q, project)
    return NextResponse.json({ success: true, data: { items } })
  } catch (e) {
    if (e instanceof LookupUnknownKeyError) {
      return NextResponse.json({ success: false, error: e.message }, { status: 400 })
    }
    if (e instanceof LookupMissingParamError) {
      return NextResponse.json({ success: false, error: e.message }, { status: 400 })
    }
    if (e instanceof LookupForbiddenError) {
      return NextResponse.json({ success: false, error: e.message }, { status: 403 })
    }
    return pmErrorResponse(e)
  }
}
