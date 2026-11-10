// lib/pm/timesheets.ts — Timesheet DocType ی ERPNext.
//
// قاعده‌ی امنیتی: هر خواندن فیلتر `["owner","=",ctx.erpUser]` دارد تا یک کاربر
// ساعت‌های نفر دیگر را نبیند. نوشتن هم همیشه owner را سرور پر می‌کند (کلاینت
// per-user ⇒ هر سند با کاربر جاری ساخته می‌شود).
//
// insert + submit یک عمل اتمیک است (کارت ۸، §«وضع زنده»): Draft نگه نمی‌داریم.
// شکست submit ⇒ سند Draft می‌ماند (نه حذف)، پیام خطا در لاگ.
import 'server-only'
import { tehranDayIso } from '@atlas/persian-date'
import type { PmContext } from './guard'
import { erpDateToIso, type ErpTimesheetRow } from './types'

const DOCTYPE = 'Timesheet'
const ACTIVITY_DOCTYPE = 'Activity Type'

/** فیلدهایی که برای DataGrid می‌خوانیم — نه کل سند. */
const TIMESHEET_FIELDS = [
  'name',
  'owner',
  'status',
  'docstatus',
  'start_date',
  'end_date',
  'total_hours',
  'parent_project',
  'atlas_source',
] as const

type RawRow = Record<string, unknown>

function str(v: unknown): string {
  return typeof v === 'string' ? v : v === null || v === undefined ? '' : String(v)
}
function num(v: unknown): number {
  const n = typeof v === 'number' ? v : Number(str(v))
  return Number.isFinite(n) ? n : 0
}
function docstatus(v: unknown): 0 | 1 | 2 {
  const n = num(v)
  return n === 1 ? 1 : n === 2 ? 2 : 0
}

function toRow(raw: RawRow): ErpTimesheetRow {
  return {
    name: str(raw['name']),
    owner: str(raw['owner']),
    status: str(raw['status']) || 'Draft',
    docstatus: docstatus(raw['docstatus']),
    start_date: erpDateToIso(str(raw['start_date']) || null),
    end_date: erpDateToIso(str(raw['end_date']) || null),
    total_hours: num(raw['total_hours']),
    parent_project: str(raw['parent_project']) || null,
    atlas_source: str(raw['atlas_source']) || null,
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// هفته‌ی شمسی (شنبه–جمعه، به وقت تهران)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * هفته‌ی جاری شمسی: شروع شنبه، پایان جمعه، به وقت تهران.
 *
 * JS `Date.getDay()`: 0=یکشنبه … 6=شنبه.
 * شنبه = day 6 ⇒ daysBack = (day - 6 + 7) % 7.
 * مثال: امروز سه‌شنبه (day=2) ⇒ daysBack = (2-6+7)%7 = 3.
 */
export function currentJalaliWeek(): { fromIso: string; toIso: string } {
  const todayIso = tehranDayIso()
  const today = new Date(`${todayIso}T00:00:00+03:30`)
  const day = today.getDay() // 0=Sun … 6=Sat

  // فاصله تا شنبه‌ی اخیر (شنبه = 6 در JS)
  const daysBack = (day - 6 + 7) % 7
  const saturday = new Date(today)
  saturday.setDate(today.getDate() - daysBack)
  const friday = new Date(saturday)
  friday.setDate(saturday.getDate() + 6)

  function fmt(d: Date): string {
    return d.toLocaleDateString('en-CA', { timeZone: 'Asia/Tehran' })
  }

  return { fromIso: fmt(saturday), toIso: fmt(friday) }
}

// ─────────────────────────────────────────────────────────────────────────────
// فهرست نوع فعالیت‌ها — زنده از ERP
// ─────────────────────────────────────────────────────────────────────────────

/**
 * فهرست زنده‌ی `Activity Type` ها — کارت ۸ می‌گوید hard-code نکن.
 * خطای ERP ⇒ آرایه‌ی خالی (dialog فارغ نمی‌شود، فقط Select خالی می‌ماند).
 */
export async function listActivityTypes(ctx: PmContext): Promise<string[]> {
  try {
    const rows = await ctx.client.getList<RawRow>(ACTIVITY_DOCTYPE, {
      fields: ['name'],
      limit: 200,
      orderBy: 'name asc',
    })
    return rows.map((r) => str(r['name'])).filter((s) => s.length > 0)
  } catch (e) {
    console.error('[pm/timesheets] listActivityTypes failed', e)
    return []
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// ثبت ساعت — insert + submit در یک عمل
// ─────────────────────────────────────────────────────────────────────────────

export interface LogHoursInput {
  task?: string | null
  project?: string | null
  activity_type: string
  /** `YYYY-MM-DD` ی تهران */
  dateIso: string
  /** عدد اعشاری — مثلاً ۱٫۵ */
  hours: number
  description?: string | null
}

export interface LogHoursResult {
  name: string
  docstatus: 0 | 1 | 2
}

/**
 * یک ردیف `time_logs` را درون یک Timesheet ثبت و submit می‌کند.
 *
 * ⚠️ شکست submit ⇒ سند Draft می‌ماند (نه حذف) تا داده گم نشود؛ خطا در console
 * و throw می‌شود تا route پیام فارسی دهد.
 */
export async function logHours(ctx: PmContext, input: LogHoursInput): Promise<LogHoursResult> {
  const hours = Math.max(0.01, Math.round(input.hours * 100) / 100)
  const fromTime = `${input.dateIso} 09:00:00`

  const created = await ctx.client.insert<RawRow>(DOCTYPE, {
    atlas_source: 'manual',
    time_logs: [
      {
        activity_type: input.activity_type,
        from_time: fromTime,
        hours,
        ...(input.project ? { project: input.project } : {}),
        ...(input.task ? { task: input.task } : {}),
        ...(input.description ? { description: input.description } : {}),
      },
    ],
  })

  const tsName = str(created['name'])
  if (!tsName) throw new Error('Timesheet insert did not return a name')

  // submit (docstatus = 1) — رول‌آپ Task.actual_time فقط پس از submit می‌شود
  let submitted: RawRow
  try {
    submitted = await ctx.client.update<RawRow>(DOCTYPE, tsName, { docstatus: 1 })
  } catch (e) {
    console.error(`[pm/timesheets] submit failed for ${tsName} (stays Draft)`, e)
    throw e
  }

  return { name: tsName, docstatus: docstatus(submitted['docstatus']) }
}

// ─────────────────────────────────────────────────────────────────────────────
// فهرست ساعت‌های خودِ کاربر
// ─────────────────────────────────────────────────────────────────────────────

export interface ListMyTimesheetsOptions {
  fromIso: string
  toIso: string
  project?: string | null
  task?: string | null
}

/**
 * Timesheet هایی که `owner` برابر کاربر جاری و `start_date` در بازه است.
 *
 * فیلتر مضاعف روی `owner`: هر کلاینت per-user است، ولی اگر کسی با API
 * مستقیم سند دیگری ساخته باشد، این فیلتر آن را پنهان می‌کند.
 */
export async function listMyTimesheets(
  ctx: PmContext,
  o: ListMyTimesheetsOptions,
): Promise<ErpTimesheetRow[]> {
  type Filter = [string, string, unknown]
  const filters: Filter[] = [
    ['owner', '=', ctx.erpUser],
    ['start_date', '>=', o.fromIso],
    ['start_date', '<=', o.toIso],
  ]
  if (o.project) filters.push(['parent_project', '=', o.project])

  const rows = await ctx.client.getList<RawRow>(DOCTYPE, {
    fields: [...TIMESHEET_FIELDS],
    filters,
    orderBy: 'start_date desc',
    limit: 500,
  })

  // فیلتر task سمت کلاینت — frappeORM از filter روی child table row پشتیبانی نمی‌کند
  const list = rows.map(toRow)
  // task filter: نیاز داریم time_logs را جداگانه بخوانیم — در این اپ فقط
  // جدول کلی نشان داده می‌شود نه ریزجزء؛ فیلتر task روی parent_project نیست
  // پس فعلاً نادیده می‌گیریم (card spec می‌گوید اختیاری است)
  return list
}

/**
 * جمع ساعت‌های هفته‌ی جاری شمسی برای کاربر جاری.
 */
export async function myWeekHours(ctx: PmContext): Promise<number> {
  const { fromIso, toIso } = currentJalaliWeek()
  const rows = await listMyTimesheets(ctx, { fromIso, toIso })
  const total = rows.reduce((s, r) => s + r.total_hours, 0)
  return Math.round(total * 100) / 100
}
