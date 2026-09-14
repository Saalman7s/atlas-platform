import { describe, expect, it } from 'vitest'
import { detectColumnMapping, detectListDate, detectListType, findHeaderRow, validateMapping } from './detect'
import { parseSheetRows } from './parse-rows'

describe('detectListType', () => {
  it('نام برگه‌های فایل واقعی (با فاصلهٔ انتهایی) را می‌شناسد', () => {
    expect(detectListType('کارکنان رسمی 14050611')).toBe('PERMANENT')
    expect(detectListType('کارکنان قرارداد مستقیم کارگری ')).toBe('DIRECT_CONTRACT')
    expect(detectListType('غیبت ')).toBe('ATTENDANCE')
    expect(detectListType('جاری')).toBe('CONTRACTOR')
    expect(detectListType('ليست شاغلين')).toBe('CONTRACTOR') // ي عربی
  })

  it('نام ناشناخته → null', () => {
    expect(detectListType('Sheet1')).toBeNull()
  })
})

describe('detectListDate', () => {
  it('عدد ۸ رقمی نام برگه مقدم بر نام فایل است', () => {
    expect(detectListDate('کارکنان رسمی 14050611', 'گزارش مورخ 14050610.xlsx')).toBe('1405/06/11')
  })

  it('اگر برگه تاریخ ندارد، از نام فایل', () => {
    expect(detectListDate('جاری', 'ليست شاغلين تا مورخ 14050609.xlsx')).toBe('1405/06/09')
  })

  it('ارقام فارسی و تاریخ نامعتبر', () => {
    expect(detectListDate('غیبت ۱۴۰۵۰۶۱۱')).toBe('1405/06/11')
    expect(detectListDate('لیست 14051340')).toBeNull()
    expect(detectListDate('کد 123456789')).toBeNull() // ۹ رقم، نه ۸
    expect(detectListDate(null, undefined)).toBeNull()
  })
})

const ATTENDANCE_ROWS: unknown[][] = [
  ['ردیف ', 'شماره پرسنلی ', 'نام و نام خانوادگی ', null],
  [1, 900001, 'آزمايشي / علي', 'غیبت '],
  [2, 900002, 'نمونه / مريم', null],
  [3, 900003, 'آزمون / رضا', 'مامور'],
]

describe('findHeaderRow', () => {
  it('ردیف «غیبت» که یک سلول پرتر از سرستون است، سرستون حساب نمی‌شود', () => {
    expect(findHeaderRow(ATTENDANCE_ROWS)).toBe(0)
  })

  it('عنوان بالای جدول رد می‌شود', () => {
    expect(findHeaderRow([['گزارش کارکنان'], [], ...ATTENDANCE_ROWS])).toBe(2)
  })
})

describe('detectColumnMapping', () => {
  it('برگهٔ غیبت: ستون بی‌نامِ دارای داده → وضعیت', () => {
    expect(detectColumnMapping(ATTENDANCE_ROWS, 0, 'ATTENDANCE')).toEqual({ personnelCode: 1, fullName: 2, attendance: 3 })
  })

  it('برگهٔ رسمی: ستون پنجم بی‌نام نادیده گرفته می‌شود', () => {
    const rows = [
      ['ردیف ', 'شماره پرسنلی ', 'نام و نام خانوادگی ', 'کد ملی ', null],
      [1, 900009, 'مثالي / يوسف', '0020000014', 'مأمور وظیفه '],
    ]
    expect(detectColumnMapping(rows, 0, 'PERMANENT')).toEqual({ personnelCode: 1, fullName: 2, nationalCode: 3 })
  })

  it('برگهٔ پیمانکاری: نام و نام خانوادگی جدا + پیمان', () => {
    const rows = [['شماره ملی', 'نام', 'نام خانوادگی', 'عنوان شغلی', 'عنوان پیمان', 'شماره پیمان']]
    expect(detectColumnMapping(rows, 0, 'CONTRACTOR')).toEqual({
      nationalCode: 0,
      firstName: 1,
      lastName: 2,
      position: 3,
      contractorName: 4,
      contractorContractNo: 5,
    })
  })
})

describe('validateMapping', () => {
  it('ستون‌های لازم هر نوع', () => {
    expect(validateMapping('PERMANENT', { personnelCode: 1, fullName: 2 })).toEqual([])
    expect(validateMapping('CONTRACTOR', { nationalCode: 0, firstName: 1 })).toEqual(['NAME_COLUMN_REQUIRED'])
    expect(validateMapping('DIRECT_CONTRACT', { fullName: 2 })).toEqual(['IDENTIFIER_COLUMN_REQUIRED'])
    expect(validateMapping('ATTENDANCE', { personnelCode: 1 })).toEqual(['ATTENDANCE_COLUMN_REQUIRED'])
  })
})

describe('parseSheetRows', () => {
  it('«خانوادگی / نام» با ي/ك عربی و فاصلهٔ اضافه جدا و نرمال می‌شود', () => {
    const rows = [
      ['ردیف ', 'شماره پرسنلی ', 'نام و نام خانوادگی ', 'کد ملی '],
      [1, 910001, 'كارگر  زاده / علي   اكبر      ', '20000014'],
    ]
    const [row] = parseSheetRows(rows, 0, { personnelCode: 1, fullName: 2, nationalCode: 3 })
    expect(row).toMatchObject({
      rowNumber: 2,
      personnelCode: '910001',
      lastName: 'کارگر زاده',
      firstName: 'علی اکبر',
      nationalCode: '0020000014', // padding ۸ رقمی
      nationalCodeInvalid: false,
    })
  })

  it('ردیف بدون کد ملی، کد ملی نامعتبر، نام بدون «/» و ردیف خالی', () => {
    const rows = [
      ['ردیف ', 'شماره پرسنلی ', 'نام و نام خانوادگی ', 'کد ملی '],
      [null, 900008, 'بي کد / ليلا', null],
      [2, 900011, 'بدون اسلش', '0020000999'],
      [null, null, null, null],
      [3, '۹۰۰۰۱۲', 'فرضي / نرگس', '٠٠٢٠٠٠٠٠٢٢'],
    ]
    const parsed = parseSheetRows(rows, 0, { personnelCode: 1, fullName: 2, nationalCode: 3 })
    expect(parsed).toHaveLength(3)
    expect(parsed[0]).toMatchObject({ nationalCode: null, nationalCodeInvalid: false, firstName: 'لیلا', lastName: 'بی کد' })
    expect(parsed[1]).toMatchObject({ nationalCode: null, rawNationalCode: '0020000999', nationalCodeInvalid: true, firstName: null, rawName: 'بدون اسلش' })
    expect(parsed[2]).toMatchObject({ rowNumber: 5, personnelCode: '900012', nationalCode: '0020000022' })
  })

  it('پیمانکاری: دو ستون نام؛ نام خالی → نام نامعتبر', () => {
    const rows = [
      ['شماره ملی', 'نام', 'نام خانوادگی', 'عنوان شغلی', 'عنوان پیمان', 'شماره پیمان'],
      ['0020000065', ' زينب', 'ساختگي ', 'منشی', 'شرکت خدمات فرضی ', '047003'],
      ['0020000073', null, null, null, null, null],
    ]
    const mapping = { nationalCode: 0, firstName: 1, lastName: 2, position: 3, contractorName: 4, contractorContractNo: 5 }
    const [a, b] = parseSheetRows(rows, 0, mapping)
    expect(a).toMatchObject({ firstName: 'زینب', lastName: 'ساختگی', contractorName: 'شرکت خدمات فرضی', contractorContractNo: '047003' })
    expect(b).toMatchObject({ nationalCode: '0020000073', firstName: null, lastName: null })
  })
})
