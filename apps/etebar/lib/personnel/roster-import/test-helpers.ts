import type { ExistingPersonnel, ParsedRosterRow } from './types'

/** رکورد ساختگی برای تست‌های منطق — مقدارهای پیش‌فرض «هرگز در لیستی نبوده» */
export function person(overrides: Partial<ExistingPersonnel> & { id: string }): ExistingPersonnel {
  return {
    personnelCode: null,
    nationalCode: null,
    firstName: 'نام',
    lastName: 'خانوادگی',
    position: null,
    employmentType: null,
    contractorName: null,
    contractorContractNo: null,
    rosterStatus: 'NOT_LISTED',
    rosterListType: null,
    rosterListDate: null,
    attendanceStatus: 'PRESENT',
    attendanceListDate: null,
    identityVerifiedAt: null,
    deletedAt: null,
    ...overrides,
  }
}

let nextRow = 2
export function row(overrides: Partial<ParsedRosterRow>): ParsedRosterRow {
  return {
    rowNumber: nextRow++,
    personnelCode: null,
    nationalCode: null,
    rawNationalCode: overrides.nationalCode ?? null,
    nationalCodeInvalid: false,
    firstName: null,
    lastName: null,
    rawName: null,
    position: null,
    contractorName: null,
    contractorContractNo: null,
    attendanceRaw: null,
    ...overrides,
  }
}
