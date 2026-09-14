import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { jsonError } from '@/lib/api-helpers'
import { exceedsRemovalThreshold, rosterImportConfigSchema, validateSheetConfigs, type SheetPlan } from './plan-workbook'
import { readWorkbook } from './read-workbook'
import { ROSTER_IMPORT_ROLES } from './server'
import type { RawSheet, RosterSheetConfig } from './types'

const MAX_FILE_BYTES = 10 * 1024 * 1024

export interface RosterImportActor {
  id: string
  email: string
  organizationId: string
}

/**
 * نقش و سازمان از دیتابیس (مثل `api/personnel/bulk-import`): نقش واقعی حتی در «پنل شخصی»، و
 * `organizationId` که سوییچر سازمانِ SUPER_ADMIN روی کاربر می‌نشاند.
 */
export async function authorizeRosterImport(): Promise<RosterImportActor | NextResponse> {
  const session = await getServerSession(authOptions)
  if (!session?.user) return jsonError('غیرمجاز', 401)

  const user = await db.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, email: true, role: true, organizationId: true, isActive: true },
  })
  if (!user?.isActive || !ROSTER_IMPORT_ROLES.includes(user.role)) {
    return jsonError('شما دسترسی لازم برای این عملیات را ندارید', 403)
  }
  if (!user.organizationId) return jsonError('لطفاً ابتدا سازمان فعال را از منوی بالا انتخاب کنید', 400)
  return { id: user.id, email: user.email ?? '', organizationId: user.organizationId }
}

export interface ParsedRosterRequest {
  fileName: string
  configs: RosterSheetConfig[]
  sheets: RawSheet[]
}

/** multipart: `file` (xlsx) + `config` (JSON `{ sheets: RosterSheetConfig[] }`) */
export async function parseRosterImportRequest(req: NextRequest): Promise<ParsedRosterRequest | NextResponse> {
  const form = await req.formData().catch(() => null)
  const file = form?.get('file')
  if (!(file instanceof File)) return jsonError('فایل یافت نشد', 400)
  if (file.size > MAX_FILE_BYTES) return jsonError('حجم فایل بیش از ۱۰ مگابایت است', 413)

  let rawConfig: unknown
  try {
    rawConfig = JSON.parse(String(form?.get('config') ?? ''))
  } catch {
    return jsonError('پیکربندی برگه‌ها نامعتبر است', 422)
  }
  const parsed = rosterImportConfigSchema.safeParse(rawConfig)
  if (!parsed.success) return jsonError('پیکربندی برگه‌ها نامعتبر است', 422)

  let sheets: RawSheet[]
  try {
    sheets = await readWorkbook(Buffer.from(await file.arrayBuffer()))
  } catch {
    return jsonError('خواندن فایل اکسل ناموفق بود', 422)
  }

  const configs = parsed.data.sheets
  const issues = validateSheetConfigs(configs, sheets.map((s) => s.name))
  if (issues.length > 0) {
    return NextResponse.json({ success: false, error: 'پیکربندی برگه‌ها کامل نیست', issues }, { status: 422 })
  }
  return { fileName: file.name, configs, sheets }
}

/** خلاصهٔ قابل ارسال به کلاینت — بدون `creates`/`updates` (دادهٔ کامل ردیف‌ها لازم نیست) */
export function summarizePlan(plan: SheetPlan) {
  const base = {
    sheetName: plan.sheetName,
    listDate: plan.listDate,
    counts: plan.counts,
    entries: plan.entries,
  }
  if (plan.kind === 'attendance') {
    return {
      ...base,
      listType: 'ATTENDANCE' as const,
      absentCount: plan.absentIds.length,
      onMissionCount: plan.onMissionIds.length,
      resetCount: plan.resetCount,
    }
  }
  return {
    ...base,
    listType: plan.listType,
    listedBefore: plan.listedBefore,
    removalAlarm: exceedsRemovalThreshold(plan),
  }
}

export type RosterSheetSummary = ReturnType<typeof summarizePlan>

export function clientIp(req: NextRequest): string | null {
  return req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || req.headers.get('x-real-ip') || null
}
