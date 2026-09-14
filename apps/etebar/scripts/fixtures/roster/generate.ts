/**
 * تولید فایل‌های اکسل **ساختگی** لیست کارکنان و غیبت با همان ساختار فایل‌های واقعی
 * (سند IDENTITY_VERIFICATION.md §۱.۱ و §۸.۴). هیچ داده‌ای از فایل واقعی این‌جا نیست — نام‌ها
 * خیالی‌اند و کدهای ملی یا سناریوهای mock بخش ۴.۶ هستند یا با checksum ساخته می‌شوند.
 *
 * ساختارِ حفظ‌شده از فایل واقعی:
 * - نام برگه‌ها با فاصلهٔ انتهایی (`کارکنان قرارداد مستقیم کارگری `، `غیبت `) و تاریخ در نام برگهٔ رسمی
 * - سرستون‌ها با فاصلهٔ انتهایی؛ ستون وضعیت برگهٔ غیبت **بی‌نام**؛ ستون پنجم بی‌نام برگهٔ رسمی
 * - نام به شکل «خانوادگی / نام» با ي/ك عربی و فاصلهٔ اضافه؛ ردیف بدون کد ملی (و بدون «ردیف»)
 * - شماره پرسنلی عددی، کد ملی متنی؛ برگهٔ پیمانکاری بدون شماره پرسنلی، با کد ملی نامعتبر،
 *   ردیف فقط-کد-ملی و یک کد ملی هم‌پوشان با برگهٔ رسمی
 * - برگهٔ غیبت: «غیبت » (با فاصله)، «غیبت»، «مامور» و شماره پرسنلی‌های بدون رکورد (unmatched)
 *
 * اجرا (از apps/etebar): `pnpm exec tsx scripts/fixtures/roster/generate.ts`
 */
import path from 'node:path'
import * as XLSX from 'xlsx'

const OUT_DIR = path.resolve(__dirname)

/** کد ملی معتبر از ۹ رقم اول */
function withCheckDigit(first9: string): string {
  let sum = 0
  for (let i = 0; i < 9; i++) sum += Number(first9[i]) * (10 - i)
  const rem = sum % 11
  return first9 + String(rem < 2 ? rem : 11 - rem)
}

// سناریوهای mock بخش ۴.۶ (checksum معتبر)
const MOCK = {
  mobileNotOwned: '0010000011',
  identityNotMatched: '0010000021',
  deceased: '0010000038',
  nameMismatch: '0010000046',
  unavailable: '0010000054',
  timeout: '0010000062',
  invalidBirthDate: '0010000070',
}
const gen = (n: number) => withCheckDigit(`0020000${String(n).padStart(2, '0')}`)

type Row = (string | number | null)[]

interface PermanentPerson {
  row: number | null
  code: number
  name: string
  nationalCode: string | null
  extra?: string
}

const PERMANENT: PermanentPerson[] = [
  { row: 1, code: 900001, name: 'آزمايشي / علي', nationalCode: MOCK.mobileNotOwned },
  { row: 2, code: 900002, name: 'نمونه پور / مريم', nationalCode: MOCK.identityNotMatched },
  { row: 3, code: 900003, name: 'آزمون / رضا', nationalCode: MOCK.deceased },
  { row: 4, code: 900004, name: 'ساختگي / کاوه', nationalCode: MOCK.nameMismatch },
  { row: 5, code: 900005, name: 'فرضي / كامران', nationalCode: MOCK.unavailable },
  { row: 6, code: 900006, name: 'تستي  /  سارا', nationalCode: MOCK.timeout },
  { row: 7, code: 900007, name: 'نمونه / حسين', nationalCode: MOCK.invalidBirthDate },
  { row: null, code: 900008, name: 'بي کد / ليلا', nationalCode: null },
  { row: 8, code: 900009, name: 'مثالي / يوسف', nationalCode: gen(1), extra: 'مأمور وظیفه ' },
  { row: 9, code: 900010, name: 'فرضي نژاد / نرگس', nationalCode: gen(2) },
]

const DIRECT_CONTRACT: PermanentPerson[] = [
  { row: 1, code: 910001, name: 'كارگر / مجيد            ', nationalCode: gen(3) },
  { row: 2, code: 910002, name: 'قراردادي / مهدي     ', nationalCode: gen(4) },
  { row: 3, code: 910003, name: 'موقت / زهرا   ', nationalCode: gen(5) },
]

const ATTENDANCE_MARKS: Record<number, string> = {
  900002: 'غیبت ',
  900007: 'غیبت',
  900005: 'مامور',
}
const UNMATCHED_ATTENDANCE: { code: number; name: string; mark: string | null }[] = [
  { code: 990001, name: 'ناموجود / پرويز', mark: 'غیبت ' },
  { code: 990002, name: 'ناموجود / شهلا', mark: null },
]

const LIST_HEADER: Row = ['ردیف ', 'شماره پرسنلی ', 'نام و نام خانوادگی ', 'کد ملی ']

function listSheet(people: PermanentPerson[], withExtraColumn: boolean): XLSX.WorkSheet {
  const rows: Row[] = [withExtraColumn ? [...LIST_HEADER, null] : LIST_HEADER]
  for (const p of people) {
    const base: Row = [p.row, p.code, p.name, p.nationalCode]
    rows.push(withExtraColumn ? [...base, p.extra ?? null] : base)
  }
  return XLSX.utils.aoa_to_sheet(rows)
}

function attendanceSheet(people: PermanentPerson[], marks: Record<number, string>): XLSX.WorkSheet {
  const rows: Row[] = [['ردیف ', 'شماره پرسنلی ', 'نام و نام خانوادگی ', null]]
  let n = 1
  for (const p of people) rows.push([n++, p.code, p.name, marks[p.code] ?? null])
  for (const u of UNMATCHED_ATTENDANCE) rows.push([n++, u.code, u.name, u.mark])
  return XLSX.utils.aoa_to_sheet(rows)
}

function staffReport(date: string, permanent: PermanentPerson[], marks: Record<number, string>): XLSX.WorkBook {
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, listSheet(permanent, true), `کارکنان رسمی ${date}`)
  XLSX.utils.book_append_sheet(wb, listSheet(DIRECT_CONTRACT, false), 'کارکنان قرارداد مستقیم کارگری ')
  XLSX.utils.book_append_sheet(wb, attendanceSheet(permanent, marks), 'غیبت ')
  return wb
}

function contractors(): XLSX.WorkBook {
  const rows: Row[] = [
    ['شماره ملی', 'نام', 'نام خانوادگی', 'عنوان شغلی', 'عنوان پیمان', 'شماره پیمان'],
    [gen(6), 'علي', 'پيمانكار ', 'کارگر خدمات', 'شرکت خدمات فرضی البرز ', '47001'],
    [gen(7), 'محمد', 'نمونه ای', 'نگهبان', 'شرکت خدمات فرضی البرز ', '47001'],
    // هم‌پوشان با برگهٔ رسمی (900009)
    [PERMANENT[8].nationalCode, 'يوسف', 'مثالي', 'راننده', 'شرکت حمل فرضی ', '47002'],
    // کد ملی نامعتبر (checksum غلط)
    ['0020000999', 'حامد', 'بي اعتبار', 'کارگر خدمات', 'شرکت حمل فرضی ', '47002'],
    // فقط کد ملی — بقیهٔ ستون‌ها خالی
    [gen(8), null, null, null, null, null],
    [gen(9), ' زينب', 'ساختگي ', 'منشی/دفتردار', 'شرکت خدمات فرضی البرز ', '047003'],
  ]
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), 'جاری')
  return wb
}

function attendanceOnly(marks: Record<number, string>): XLSX.WorkBook {
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, attendanceSheet(PERMANENT, marks), 'غیبت ')
  return wb
}

export const FIXTURES = {
  /** سناریو ۱ — «گزارش کارکنان» سه‌برگه */
  'staff-report-14050611.xlsx': () => staffReport('14050611', PERMANENT, ATTENDANCE_MARKS),
  /** سناریو ۲ — همان فایل بدون 900010 (فرضي نژاد / نرگس) */
  'staff-report-14050612-minus-one.xlsx': () =>
    staffReport('14050612', PERMANENT.filter((p) => p.code !== 900010), ATTENDANCE_MARKS),
  /** سناریو ۳ — «لیست شاغلین» پیمانکاری با یک کد ملی هم‌پوشان */
  'contractors-14050609.xlsx': contractors,
  /** سناریو ۱۱ — فقط برگهٔ غیبت؛ 900003 (حاضر در فایل ۱) هم غایب می‌شود */
  'attendance-14050615.xlsx': () => attendanceOnly({ ...ATTENDANCE_MARKS, 900003: 'غیبت ' }),
}

export const FIXTURE_CODES = { MOCK, PERMANENT, DIRECT_CONTRACT, UNMATCHED_ATTENDANCE, gen }

if (require.main === module) {
  for (const [name, build] of Object.entries(FIXTURES)) {
    XLSX.writeFile(build(), path.join(OUT_DIR, name))
    console.log('wrote', name)
  }
}
