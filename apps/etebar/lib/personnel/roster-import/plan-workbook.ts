import { z } from 'zod'
import { isValidJalaliDate } from '@atlas/kyc/utils'
import { validateMapping } from './detect'
import { parseSheetRows } from './parse-rows'
import { applyListPlan, LIST_PRIORITY, planListSheet, type ListSheetPlan } from './plan-list'
import { applyAttendancePlan, planAttendanceSheet, type AttendanceSheetPlan } from './plan-attendance'
import { ROSTER_FIELDS, ROSTER_LIST_TYPES, type ExistingPersonnel, type RawSheet, type RosterSheetConfig } from './types'

export type SheetPlan = ({ kind: 'list' } & ListSheetPlan) | ({ kind: 'attendance' } & AttendanceSheetPlan)

/** کد خطای پیکربندی — پیام فارسی/انگلیسی در i18n (`rosterImport.configErrors.*`) */
export type RosterConfigError =
  | 'NO_ACTIVE_SHEET'
  | 'DUPLICATE_LIST_TYPE'
  | 'INVALID_LIST_DATE'
  | 'SHEET_NOT_FOUND'
  | 'NAME_COLUMN_REQUIRED'
  | 'IDENTIFIER_COLUMN_REQUIRED'
  | 'PERSONNEL_CODE_COLUMN_REQUIRED'
  | 'ATTENDANCE_COLUMN_REQUIRED'

export const rosterSheetConfigSchema = z.object({
  sheetName: z.string().min(1),
  listType: z.enum(ROSTER_LIST_TYPES).nullable(),
  listDate: z.string(),
  headerRowIndex: z.number().int().min(0),
  mapping: z.partialRecord(z.enum(ROSTER_FIELDS), z.number().int().min(0)),
})

export const rosterImportConfigSchema = z.object({
  sheets: z.array(rosterSheetConfigSchema).min(1),
})

export interface ConfigIssue {
  sheetName: string | null
  code: RosterConfigError
}

/**
 * مشکلات پیکربندی wizard: دست‌کم یک برگهٔ فعال، هر نوع لیست حداکثر یک برگه (وگرنه snapshot برگهٔ
 * دوم افراد برگهٔ اول را REMOVED می‌کند)، تاریخ جلالی معتبر، ستون‌های لازم هر نوع.
 */
export function validateSheetConfigs(configs: RosterSheetConfig[], sheetNames: string[]): ConfigIssue[] {
  const issues: ConfigIssue[] = []
  const active = configs.filter((c) => c.listType !== null)
  if (active.length === 0) issues.push({ sheetName: null, code: 'NO_ACTIVE_SHEET' })

  const seenTypes = new Set<string>()
  for (const c of active) {
    if (!sheetNames.includes(c.sheetName)) issues.push({ sheetName: c.sheetName, code: 'SHEET_NOT_FOUND' })
    if (seenTypes.has(c.listType!)) issues.push({ sheetName: c.sheetName, code: 'DUPLICATE_LIST_TYPE' })
    seenTypes.add(c.listType!)
    if (!isValidJalaliDate(c.listDate)) issues.push({ sheetName: c.sheetName, code: 'INVALID_LIST_DATE' })
    for (const problem of validateMapping(c.listType!, c.mapping)) issues.push({ sheetName: c.sheetName, code: problem })
  }
  return issues
}

/** ترتیب اجرا: لیست‌ها به اولویت (PERMANENT → DIRECT_CONTRACT → CONTRACTOR)، **غیبت آخر** */
export function orderActiveSheets(configs: RosterSheetConfig[]): RosterSheetConfig[] {
  const rank = (c: RosterSheetConfig) => (c.listType === 'ATTENDANCE' ? 0 : LIST_PRIORITY[c.listType as keyof typeof LIST_PRIORITY])
  return configs.filter((c) => c.listType !== null).sort((a, b) => rank(b) - rank(a))
}

/** برنامهٔ یک برگه روی تصویر داده‌شده — commit همین را داخل تراکنش هر برگه روی دادهٔ تازهٔ DB صدا می‌زند */
export function planSheet(config: RosterSheetConfig, sheet: RawSheet, existing: ExistingPersonnel[]): SheetPlan {
  const rows = parseSheetRows(sheet.rows, config.headerRowIndex, config.mapping)
  if (config.listType === 'ATTENDANCE') {
    return { kind: 'attendance', ...planAttendanceSheet({ sheetName: config.sheetName, listDate: config.listDate, rows, existing }) }
  }
  return {
    kind: 'list',
    ...planListSheet({ sheetName: config.sheetName, listType: config.listType!, listDate: config.listDate, rows, existing }),
  }
}

export function applySheetPlan(existing: ExistingPersonnel[], plan: SheetPlan): ExistingPersonnel[] {
  return plan.kind === 'attendance' ? applyAttendancePlan(existing, plan) : applyListPlan(existing, plan)
}

/**
 * پیش‌نمایش کل فایل: برگه‌ها به ترتیب `orderActiveSheets` و هر برگه روی نتیجهٔ درون‌حافظهٔ برگهٔ
 * قبلی — تا برگهٔ غیبت رکوردهایی را که لیست همان فایل تازه می‌سازد هم ببیند.
 */
export function planWorkbook(configs: RosterSheetConfig[], sheets: RawSheet[], existing: ExistingPersonnel[]): SheetPlan[] {
  let snapshot = existing
  const plans: SheetPlan[] = []
  for (const config of orderActiveSheets(configs)) {
    const sheet = sheets.find((s) => s.name === config.sheetName)
    if (!sheet) continue
    const plan = planSheet(config, sheet, snapshot)
    plans.push(plan)
    snapshot = applySheetPlan(snapshot, plan)
  }
  return plans
}

/** هشدار قرمز wizard (§۱۰): حذف‌شده‌ها بیش از ۱۰٪ LISTED قبلی همان نوع */
export const REMOVAL_WARNING_RATIO = 0.1

export function exceedsRemovalThreshold(plan: Pick<ListSheetPlan, 'listedBefore' | 'removedIds'>): boolean {
  return plan.listedBefore > 0 && plan.removedIds.length / plan.listedBefore > REMOVAL_WARNING_RATIO
}
