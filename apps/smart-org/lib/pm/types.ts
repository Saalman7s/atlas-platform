// lib/pm/types.ts — شکل داده‌ی ERPNext که اپ می‌شناسد + کمک‌تابع‌های خالص.
//
// قرارداد کارت ۶ ی SMO-M42: کارت‌های ۷/۸/۹ همین امضاها را import می‌کنند.
// ⚠️ این فایل **client-safe** است (هیچ `server-only`، هیچ `db`، هیچ fetch) چون
// برچسب‌های فارسی را کامپوننت‌های `'use client'` ی کارت ۷/۸ هم لازم دارند.

// ─────────────────────────────────────────────────────────────────────────────
// وضعیت و اولویت — مقدارهای استاندارد ERPNext v16 (DocType ی Task)، نه مقدار خودمان.
// ─────────────────────────────────────────────────────────────────────────────

export type ErpTaskStatus =
  | 'Open'
  | 'Working'
  | 'Pending Review'
  | 'Overdue'
  | 'Template'
  | 'Completed'
  | 'Cancelled'

export type ErpTaskPriority = 'Low' | 'Medium' | 'High' | 'Urgent'

export interface ErpProjectRow {
  /** نام سند در ERPNext — `PROJ-####` (نه `project_name`). */
  name: string
  project_name: string
  status: 'Open' | 'Completed' | 'Cancelled'
  customer: string | null
  /** ISO (`YYYY-MM-DD`) پس از `erpDateToIso` — نه شکل خام فرپی. */
  expected_start_date: string | null
  expected_end_date: string | null
  percent_complete: number
  /** ساعت ثبت‌شده (رول‌آپ Timesheet ها). */
  actual_time: number
  atlas_workspace_id: string | null
}

export interface ErpTaskRow {
  name: string
  subject: string
  project: string | null
  status: ErpTaskStatus
  priority: ErpTaskPriority
  exp_start_date: string | null
  exp_end_date: string | null
  expected_time: number
  actual_time: number
  progress: number
  parent_task: string | null
  /** رشته‌ی JSON ی ToDo ها — با `parseAssign` بخوانید، نه `JSON.parse` ی خام. */
  _assign: string | null
  atlas_target_value: string | null
  atlas_expected_output: string | null
  atlas_session_code: string | null
  atlas_unit: string | null
}

export interface ErpTimesheetLog {
  idx: number
  activity_type: string | null
  from_time: string
  hours: number
  project: string | null
  task: string | null
  description: string | null
}

export interface ErpTimesheetRow {
  name: string
  owner: string
  status: string
  /** ۰ پیش‌نویس، ۱ ثبت‌شده (submitted)، ۲ لغو — Timesheet ی فرپی submittable است. */
  docstatus: 0 | 1 | 2
  start_date: string | null
  end_date: string | null
  total_hours: number
  parent_project: string | null
  atlas_source: string | null
  time_logs?: ErpTimesheetLog[]
}

// ─────────────────────────────────────────────────────────────────────────────
// برچسب‌های فارسی — کلید انگلیسی همان مقدار ERPNext می‌ماند (فیلتر و PATCH با آن).
// ─────────────────────────────────────────────────────────────────────────────

export const TASK_STATUS_LABELS: Record<ErpTaskStatus, string> = {
  Open: 'باز',
  Working: 'در حال انجام',
  'Pending Review': 'در انتظار بازبینی',
  Overdue: 'دیرکرد',
  Template: 'الگو',
  Completed: 'انجام‌شده',
  Cancelled: 'لغو‌شده',
}

export const TASK_PRIORITY_LABELS: Record<ErpTaskPriority, string> = {
  Low: 'کم',
  Medium: 'متوسط',
  High: 'زیاد',
  Urgent: 'فوری',
}

// ─────────────────────────────────────────────────────────────────────────────
// کمک‌تابع‌های خالص
// ─────────────────────────────────────────────────────────────────────────────

/**
 * فیلدهای `Date` ی فرپی با وجود fieldtype ی `Date` به‌شکل `"2026-11-20 00:00:00"`
 * برمی‌گردند (سنجیده‌ی SMO-M42 روی dev) — این تابع فقط بخش تاریخ را نگه می‌دارد تا
 * `toJalali` و `JalaliDatePicker` همان `YYYY-MM-DD` ی مورد انتظارشان را بگیرند.
 * رشته‌ی خالی ی فرپی (`""`) هم مثل null است، نه یک تاریخ نامعتبر.
 */
export function erpDateToIso(v: string | null | undefined): string | null {
  if (v === null || v === undefined) return null
  const raw = String(v).trim()
  if (raw.length === 0) return null
  const match = /^(\d{4}-\d{2}-\d{2})/.exec(raw)
  return match ? match[1] : null
}

/**
 * `_assign` ی فرپی رشته‌ای JSON است («`["a@b.ir"]`») و هر سه حالت «null»، «خالی» و
 * «JSON ی خراب» در عمل دیده می‌شود ⇒ همیشه آرایه برمی‌گردد، هرگز throw نمی‌کند.
 */
export function parseAssign(raw: string | null | undefined): string[] {
  if (raw === null || raw === undefined) return []
  const text = String(raw).trim()
  if (text.length === 0) return []
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    return []
  }
  if (!Array.isArray(parsed)) return []
  return parsed.filter((v): v is string => typeof v === 'string' && v.length > 0)
}

/**
 * «پیش‌نویس» = تسکی که سه فیلد الزامی ی قاعده‌ی سعید را ندارد: مهلت، عدد هدف،
 * خروجی مورد انتظار (PLAN §۵ کارت ۷). ERPNext این سه را الزامی نمی‌کند، پس گیت
 * در UI است و این تابع تنها جای تعریف آن.
 */
export function isDraftTask(
  t: Pick<ErpTaskRow, 'exp_end_date' | 'atlas_target_value' | 'atlas_expected_output'>,
): boolean {
  const missing = (v: string | null | undefined) => v === null || v === undefined || String(v).trim().length === 0
  return missing(t.exp_end_date) || missing(t.atlas_target_value) || missing(t.atlas_expected_output)
}
