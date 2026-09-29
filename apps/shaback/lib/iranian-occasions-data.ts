/**
 * Static Iranian occasions for the content calendar (F2).
 *
 * Fixed-Jalali occasions (Nowruz, Sizdah Bedar, Yalda, ...) are generated for
 * any requested year. Hijri-based religious occasions (Ramadan, Ashura, Eid
 * Fitr, ...) shift ~11 days earlier each Jalali year and cannot be computed
 * from a simple formula here — they are hardcoded per Jalali year below.
 * TODO: extend FIXED_HIJRI_BASED_OCCASIONS with more years as this table runs out.
 */
export interface StaticOccasion {
  jalaliYear: number;
  jalaliMonth: number;
  jalaliDay: number;
  title: string;
  category: 'national' | 'religious' | 'commercial';
}

// Same every Jalali year — month/day only, expanded per requested year.
const FIXED_JALALI_OCCASIONS: Array<{
  jalaliMonth: number;
  jalaliDay: number;
  title: string;
  category: StaticOccasion['category'];
}> = [
  { jalaliMonth: 1, jalaliDay: 1, title: 'عید نوروز', category: 'national' },
  { jalaliMonth: 1, jalaliDay: 12, title: 'روز جمهوری اسلامی', category: 'national' },
  { jalaliMonth: 1, jalaliDay: 13, title: 'سیزده‌به‌در', category: 'national' },
  { jalaliMonth: 3, jalaliDay: 14, title: 'رحلت امام خمینی', category: 'national' },
  { jalaliMonth: 9, jalaliDay: 30, title: 'شب یلدا', category: 'national' },
  { jalaliMonth: 11, jalaliDay: 22, title: 'پیروزی انقلاب اسلامی', category: 'national' },
  { jalaliMonth: 12, jalaliDay: 29, title: 'روز ملی شدن صنعت نفت', category: 'national' },
];

// Hijri-based (shift ~11 days earlier each Jalali year) — hardcoded per year.
const FIXED_HIJRI_BASED_OCCASIONS: StaticOccasion[] = [
  { jalaliYear: 1404, jalaliMonth: 10, jalaliDay: 8, title: 'تاسوعای حسینی', category: 'religious' },
  { jalaliYear: 1404, jalaliMonth: 10, jalaliDay: 9, title: 'عاشورای حسینی', category: 'religious' },
  { jalaliYear: 1404, jalaliMonth: 12, jalaliDay: 27, title: 'شروع ماه رمضان', category: 'religious' },
  { jalaliYear: 1405, jalaliMonth: 1, jalaliDay: 27, title: 'عید فطر', category: 'religious' },
  { jalaliYear: 1405, jalaliMonth: 9, jalaliDay: 27, title: 'تاسوعای حسینی', category: 'religious' },
  { jalaliYear: 1405, jalaliMonth: 9, jalaliDay: 28, title: 'عاشورای حسینی', category: 'religious' },
  { jalaliYear: 1406, jalaliMonth: 9, jalaliDay: 17, title: 'تاسوعای حسینی', category: 'religious' },
  { jalaliYear: 1406, jalaliMonth: 9, jalaliDay: 18, title: 'عاشورای حسینی', category: 'religious' },
];

// Commercial/sale-driven occasions — same Jalali month/day every year.
const COMMERCIAL_OCCASIONS: Array<{
  jalaliMonth: number;
  jalaliDay: number;
  title: string;
}> = [
  { jalaliMonth: 12, jalaliDay: 1, title: 'شروع حراج پایان سال' },
];

export function getOccasionsForJalaliMonth(jalaliYear: number, jalaliMonth: number): StaticOccasion[] {
  const fixed = FIXED_JALALI_OCCASIONS.filter((o) => o.jalaliMonth === jalaliMonth).map((o) => ({
    ...o,
    jalaliYear,
  }));

  const commercial = COMMERCIAL_OCCASIONS.filter((o) => o.jalaliMonth === jalaliMonth).map((o) => ({
    ...o,
    jalaliYear,
    category: 'commercial' as const,
  }));

  const hijriBased = FIXED_HIJRI_BASED_OCCASIONS.filter(
    (o) => o.jalaliYear === jalaliYear && o.jalaliMonth === jalaliMonth,
  );

  return [...fixed, ...commercial, ...hijriBased];
}
