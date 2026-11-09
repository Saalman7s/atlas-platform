/**
 * نوع‌های منطق خالص ورود لیست کارکنان و غیبت (سند IDENTITY_VERIFICATION.md §۶.۱ و §۷.۱).
 *
 * عمداً از `@prisma/etebar-client` import نمی‌شوند تا هستهٔ منطق بدون Prisma تست‌پذیر بماند —
 * union‌های رشته‌ای زیر دقیقاً هم‌ارز enumهای schema هستند و به آن‌ها قابل انتساب‌اند.
 */

export type RosterListType = 'PERMANENT' | 'DIRECT_CONTRACT' | 'CONTRACTOR' | 'ATTENDANCE'
/** نوع‌های «لیست» (غیر از برگهٔ غیبت) — فقط این‌ها روی `rosterListType` می‌نشینند */
export type MemberListType = Exclude<RosterListType, 'ATTENDANCE'>
export type RosterStatus = 'NOT_LISTED' | 'LISTED' | 'REMOVED'
export type AttendanceStatus = 'PRESENT' | 'ABSENT' | 'ON_MISSION'
export type EmploymentType = 'PERMANENT' | 'CONTRACT' | 'THIRD_PARTY'

export const MEMBER_LIST_TYPES = ['PERMANENT', 'DIRECT_CONTRACT', 'CONTRACTOR'] as const satisfies readonly MemberListType[]
export const ROSTER_LIST_TYPES = ['PERMANENT', 'DIRECT_CONTRACT', 'CONTRACTOR', 'ATTENDANCE'] as const satisfies readonly RosterListType[]

/** فیلدهای قابل نگاشت از ستون‌های برگه */
export type RosterField =
  | 'personnelCode'
  | 'nationalCode'
  | 'fullName' // «خانوادگی / نام»
  | 'firstName'
  | 'lastName'
  | 'position'
  | 'contractorName'
  | 'contractorContractNo'
  | 'attendance' // ستون وضعیت برگهٔ غیبت (در فایل واقعی بی‌نام)

export const ROSTER_FIELDS = [
  'personnelCode',
  'nationalCode',
  'fullName',
  'firstName',
  'lastName',
  'position',
  'contractorName',
  'contractorContractNo',
  'attendance',
] as const satisfies readonly RosterField[]

/** فیلد → ایندکس ستون (0-based) */
export type RosterColumnMapping = Partial<Record<RosterField, number>>

export interface RosterSheetConfig {
  sheetName: string
  /** `null` = «نادیده بگیر» */
  listType: RosterListType | null
  /** جلالی `YYYY/MM/DD` با ارقام لاتین */
  listDate: string
  /** ایندکس ردیف سرستون (0-based)؛ داده از ردیف بعد شروع می‌شود */
  headerRowIndex: number
  mapping: RosterColumnMapping
}

/** خروجی `readWorkbook` — سلول‌های خام هر برگه */
export interface RawSheet {
  name: string
  rows: unknown[][]
}

/** یک ردیف نرمال‌شده از برگه */
export interface ParsedRosterRow {
  /** شمارهٔ ردیف در اکسل (1-based) */
  rowNumber: number
  personnelCode: string | null
  /** فقط کد ملی معتبر و نرمال‌شده؛ نامعتبر → `null` با `nationalCodeInvalid` */
  nationalCode: string | null
  rawNationalCode: string | null
  nationalCodeInvalid: boolean
  firstName: string | null
  lastName: string | null
  /** متن خام نام برای گزارش */
  rawName: string | null
  position: string | null
  contractorName: string | null
  contractorContractNo: string | null
  /** مقدار خام ستون وضعیت (فقط برگهٔ غیبت) */
  attendanceRaw: string | null
}

/**
 * تصویر رکوردهای موجود `Personnel` سازمان که منطق روی آن تصمیم می‌گیرد. `mobile`، `birthDate`،
 * `userId` و snapshot احراز هویت عمداً این‌جا نیستند: منطق نه آن‌ها را می‌خواند نه می‌نویسد.
 * فقط `identityVerifiedAt` لازم است تا نام رکورد احراز‌شده بازنویسی نشود.
 */
export interface ExistingPersonnel {
  id: string
  personnelCode: string | null
  nationalCode: string | null
  firstName: string
  lastName: string
  position: string | null
  employmentType: EmploymentType | null
  contractorName: string | null
  contractorContractNo: string | null
  rosterStatus: RosterStatus
  rosterListType: RosterListType | null
  rosterListDate: string | null
  attendanceStatus: AttendanceStatus
  attendanceListDate: string | null
  identityVerifiedAt: Date | string | null
  deletedAt: Date | string | null
}

/** تنها فیلدهایی که ورود لیست اجازهٔ نوشتنشان را دارد (تست: هیچ کلید دیگری نوشته نمی‌شود) */
export type RosterWritableData = Partial<
  Pick<
    ExistingPersonnel,
    | 'personnelCode'
    | 'nationalCode'
    | 'firstName'
    | 'lastName'
    | 'position'
    | 'employmentType'
    | 'contractorName'
    | 'contractorContractNo'
    | 'rosterStatus'
    | 'rosterListType'
    | 'rosterListDate'
  >
>

export const ROSTER_WRITABLE_KEYS: readonly (keyof RosterWritableData)[] = [
  'personnelCode',
  'nationalCode',
  'firstName',
  'lastName',
  'position',
  'employmentType',
  'contractorName',
  'contractorContractNo',
  'rosterStatus',
  'rosterListType',
  'rosterListDate',
]

export type RosterReportKind =
  | 'NAME_INVALID' // نام خالی یا «خانوادگی / نام» بدون `/` — ردیف اعمال نشد
  | 'INVALID_NATIONAL_CODE' // ردیف اعمال شد با کد ملی `null`
  | 'MISSING_NATIONAL_CODE'
  | 'MISSING_PERSONNEL_CODE' // برگهٔ غیبت: بدون شماره پرسنلی
  | 'DUPLICATE_IN_FILE'
  | 'CODE_CONFLICT' // کد ملی و شماره پرسنلی به دو فرد متفاوت اشاره می‌کنند
  | 'CODE_NOT_FILLED' // کد خالی رکورد پر نشد چون مال رکورد دیگری است
  | 'DELETED_RECORD' // کد متعلق به پرسنل حذف‌شده است
  | 'AMBIGUOUS_NAME' // تطبیق با نام بیش از یک رکورد → رکورد جدید ساخته شد
  | 'POSSIBLE_DUPLICATE' // رکورد دیگری با همین نام و کدهای مکمل وجود دارد — باید دستی ادغام شود
  | 'NAME_NOT_UPDATED_VERIFIED'
  | 'OVERLAP' // در لیست با اولویت بالاتر LISTED است
  | 'UNKNOWN_ATTENDANCE'
  | 'UNMATCHED' // برگهٔ غیبت: شماره پرسنلی بدون رکورد
  | 'REMOVED' // LISTED → REMOVED

export type RosterReportSeverity = 'error' | 'warning' | 'info'

export interface RosterReportEntry {
  sheetName: string
  /** شمارهٔ ردیف اکسل؛ برای `REMOVED` (رکوردی که در برگه نیست) `null` */
  row: number | null
  kind: RosterReportKind
  severity: RosterReportSeverity
  personnelCode: string | null
  nationalCode: string | null
  name: string | null
  /** مقدار خام مشکل‌دار (مثلاً کد ملی نامعتبر یا وضعیت ناشناخته) */
  value?: string | null
}

export interface RosterPlanCounts {
  /** ردیف‌های غیرخالی برگه */
  totalRows: number
  createdCount: number
  updatedCount: number
  removedCount: number
  unmatchedCount: number
  errorCount: number
  warningCount: number
}
