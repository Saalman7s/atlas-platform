/**
 * فایل اکسل **ساختگی** هم‌ساختار با فایل مرجع سهامداران (SHAREHOLDER_REGISTER.md §۲ و ۹، سناریوی
 * ۱). هیچ داده‌ای از فایل واقعی این‌جا نیست — نام‌ها خیالی‌اند، کدهای ملی با checksum ساخته
 * می‌شوند. ناهنجاری‌های حفظ‌شده از تحلیل §۲:
 *
 * - ۲ کد ملی ۹ رقمی (بدون صفر اول) + ۱ کاملاً نامعتبر
 * - تاریخ تولد: بیشتر دو رقمی با فاصلهٔ اضافه (`59/ 9/ 18`)، چند چهاررقمی، ۱ بدشکل
 * - موبایل: چند بدون صفر اول، چند خالی
 * - محل صدور: ۱ خالی؛ محل خدمت شامل «بازنشسته»
 * - ستون «شماره مسلسل» با چند ردیف سری «ب» (ت-گ-ب-X) — اسکریپت این ستون را نمی‌خواند/نادیده می‌گیرد
 * - تعداد سهام اولیهٔ اعشاری برای چند ردیف (سری ب سابق)
 *
 * اجرا (از apps/etebar): `pnpm exec tsx scripts/fixtures/shareholder-register/generate.ts`
 */
import path from 'node:path'
import * as XLSX from 'xlsx'

const OUT_DIR = path.resolve(__dirname)

function withCheckDigit(first9: string): string {
  let sum = 0
  for (let i = 0; i < 9; i++) sum += Number(first9[i]) * (10 - i)
  const rem = sum % 11
  return first9 + String(rem < 2 ? rem : 11 - rem)
}
const gen = (n: number) => withCheckDigit(`0030000${String(n).padStart(2, '0')}`)

const HEADER = [
  'ردیف',
  'شماره مسلسل',
  'شماره عضویت',
  'نام',
  'نام خانوادگی',
  'کد ملی',
  'محل صدور',
  'نام پدر',
  'ش ش',
  'ت ت',
  'ارزش اسمی',
  'تعداد سهام اولیه',
  'تعداد سهام به همراه سود',
  'محل خدمت',
  'تلفن همراه',
]

interface FixtureRow {
  membershipNumber: number
  serial: string
  firstName: string
  lastName: string
  nationalCode: string | null
  idIssuePlace: string | null
  fatherName: string
  idBookletNumber: string
  birthDate: string
  initialQty: number
  workPlace: string
  mobile: string | null
}

const ROWS: FixtureRow[] = [
  { membershipNumber: 1, serial: 'ت-گ-الف-1', firstName: 'علی', lastName: 'آزمایشی', nationalCode: gen(1), idIssuePlace: 'مشهد', fatherName: 'حسن', idBookletNumber: '1001', birthDate: '59/ 9/ 18', initialQty: 10, workPlace: 'منطقهٔ یک', mobile: '9120000001' },
  { membershipNumber: 2, serial: 'ت-گ-الف-2', firstName: 'مریم', lastName: 'نمونه‌پور', nationalCode: gen(2), idIssuePlace: 'نیشابور', fatherName: 'رضا', idBookletNumber: '1002', birthDate: '60/12/ 1', initialQty: 5, workPlace: 'منطقهٔ دو', mobile: '09120000002' },
  { membershipNumber: 3, serial: 'ت-گ-الف-3', firstName: 'رضا', lastName: 'آزمون', nationalCode: gen(3).slice(1), idIssuePlace: 'مشهد', fatherName: 'کاوه', idBookletNumber: '1003', birthDate: '1358/03/25', initialQty: 8, workPlace: 'واحد اداری', mobile: null }, // کد ملی ۹ رقمی
  { membershipNumber: 4, serial: 'ت-گ-الف-4', firstName: 'کاوه', lastName: 'ساختگی', nationalCode: gen(4).slice(1), idIssuePlace: '', fatherName: 'یوسف', idBookletNumber: '1004', birthDate: '61/ 1/ 5', initialQty: 12, workPlace: 'بازنشسته', mobile: '9120000004' }, // کد ملی ۹ رقمی + محل صدور خالی
  { membershipNumber: 5, serial: 'ت-گ-الف-5', firstName: 'سارا', lastName: 'تستی', nationalCode: '0030000999', idIssuePlace: 'مشهد', fatherName: 'محمود', idBookletNumber: '1005', birthDate: 'نامعلوم', initialQty: 6, workPlace: 'منطقهٔ یک', mobile: '09120000005' }, // کد ملی نامعتبر + تاریخ بدشکل
  { membershipNumber: 6, serial: 'ت-گ-الف-6', firstName: 'حسین', lastName: 'نمونه', nationalCode: gen(6), idIssuePlace: 'سبزوار', fatherName: 'یوسف', idBookletNumber: '1006', birthDate: '58/ 7/30', initialQty: 20, workPlace: 'منطقهٔ سه', mobile: '09120000006' },
  { membershipNumber: 7, serial: 'ت-گ-الف-7', firstName: 'لیلا', lastName: 'فرضی‌نژاد', nationalCode: gen(7), idIssuePlace: 'مشهد', fatherName: 'اکبر', idBookletNumber: '1007', birthDate: '1362/02/14', initialQty: 15, workPlace: 'واحد فنی', mobile: null }, // موبایل خالی
  { membershipNumber: 8, serial: 'ت-گ-الف-8', firstName: 'یوسف', lastName: 'مثالی', nationalCode: gen(8), idIssuePlace: 'تربت‌حیدریه', fatherName: 'داوود', idBookletNumber: '1008', birthDate: '63/ 5/ 9', initialQty: 4, workPlace: 'بازنشسته', mobile: '9120000008' },
  { membershipNumber: 337, serial: 'ت-گ-ب-1', firstName: 'نرگس', lastName: 'قراردادی', nationalCode: gen(9), idIssuePlace: 'مشهد', fatherName: 'جواد', idBookletNumber: '1009', birthDate: '64/11/22', initialQty: 3.5, workPlace: 'منطقهٔ دو', mobile: '09120000009' },
  { membershipNumber: 338, serial: 'ت-گ-ب-2', firstName: 'زهرا', lastName: 'موقتی', nationalCode: gen(10), idIssuePlace: 'مشهد', fatherName: 'اسماعیل', idBookletNumber: '1010', birthDate: '65/ 4/17', initialQty: 3.5, workPlace: 'منطقهٔ دو', mobile: '09120000010' },
]

function buildSheet(): XLSX.WorkSheet {
  const rows: (string | number | null)[][] = [HEADER]
  let i = 1
  for (const r of ROWS) {
    rows.push([
      i++,
      r.serial,
      r.membershipNumber,
      r.firstName,
      r.lastName,
      r.nationalCode,
      r.idIssuePlace,
      r.fatherName,
      r.idBookletNumber,
      r.birthDate,
      1_000_000,
      r.initialQty,
      Math.round(r.initialQty * 2 * 100) / 100,
      r.workPlace,
      r.mobile,
    ])
  }
  return XLSX.utils.aoa_to_sheet(rows)
}

export function buildWorkbook(): XLSX.WorkBook {
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, buildSheet(), 'سهامداران')
  return wb
}

export const FIXTURE_ROWS = ROWS

if (require.main === module) {
  XLSX.writeFile(buildWorkbook(), path.join(OUT_DIR, 'shareholder-register-fixture.xlsx'))
  console.log('wrote shareholder-register-fixture.xlsx')
}
