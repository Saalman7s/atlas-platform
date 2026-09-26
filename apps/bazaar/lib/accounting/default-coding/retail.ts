// فاز ۲۴ گام ۱ / کارت ۲ — نسخهٔ «فروشگاهی» درخت پیش‌فرض.
//
// ساختار و محتوا از apps/bazaar/lib/sample-data/index.ts خطوط ۲۲–۷۴
// (sampleChartOfAccounts) گرفته شده — همان شش گروه و همان نام‌های فارسی. عوض‌شده نسبت
// به مبدأ: (۱) کدها ارقام لاتین‌اند (ت۴)، نه فارسی؛ (۲) حساب‌های کلیدی `systemKey`
// می‌گیرند (ت۸)؛ (۳) هیچ ردیف تفصیلی (سطح TAFSILI) نمونه‌ای مثل «صندوق شعبهٔ مرکزی» یا
// «بانک ملت — شعبهٔ ولیعصر» کپی نشده — آن‌ها نمونه‌های دموی sample-data برای یک سازمان
// ساختگی‌اند، نه بخشی از یک کدینگ *پیش‌فرض* عمومی؛ اگر این‌جا می‌ماندند هر سازمان تازه
// با یک شعبهٔ فرضی و یک بانک فرضی بالا می‌آمد. سطح تفصیلی را خودِ حسابدار می‌سازد.
// 🔴 sample-data/index.ts هرگز از این‌جا import یا ادیت نمی‌شود (ت۹) — این فقط همان
// محتوا با محل و شکل تازه است، مبدأ دست‌نخورده می‌ماند چون buildLedger() هنوز رویش
// سوار است.
import type { DefaultAccountSeed } from '../types'

export const retailAccounts: DefaultAccountSeed[] = [
  // گروه ۱ — دارایی جاری
  { code: '1', name: 'دارایی جاری', level: 'GROUP', nature: 'DEBIT', parentCode: null },
  { code: '11', name: 'موجودی نقد و بانک', level: 'KOL', nature: 'DEBIT', parentCode: '1' },
  { code: '1101', name: 'صندوق', level: 'MOIN', nature: 'DEBIT', parentCode: '11', systemKey: 'CASH' },
  { code: '1102', name: 'بانک', level: 'MOIN', nature: 'DEBIT', parentCode: '11', systemKey: 'BANK' },
  { code: '12', name: 'حساب‌های دریافتنی', level: 'KOL', nature: 'DEBIT', parentCode: '1' },
  { code: '1201', name: 'مشتریان', level: 'MOIN', nature: 'DEBIT', parentCode: '12', systemKey: 'AR_CUSTOMERS' },
  { code: '1202', name: 'چک‌های دریافتنی', level: 'MOIN', nature: 'DEBIT', parentCode: '12' },
  { code: '13', name: 'موجودی کالا', level: 'KOL', nature: 'DEBIT', parentCode: '1' },
  { code: '1301', name: 'موجودی کالای فروشگاهی', level: 'MOIN', nature: 'DEBIT', parentCode: '13', systemKey: 'INVENTORY' },

  // گروه ۲ — دارایی غیرجاری
  { code: '2', name: 'دارایی غیرجاری', level: 'GROUP', nature: 'DEBIT', parentCode: null },
  { code: '21', name: 'دارایی ثابت مشهود', level: 'KOL', nature: 'DEBIT', parentCode: '2' },
  { code: '2101', name: 'اثاثه و تجهیزات فروشگاه', level: 'MOIN', nature: 'DEBIT', parentCode: '21' },
  { code: '2102', name: 'استهلاک انباشتهٔ اثاثه', level: 'MOIN', nature: 'CREDIT', parentCode: '21' },

  // گروه ۳ — بدهی جاری
  { code: '3', name: 'بدهی جاری', level: 'GROUP', nature: 'CREDIT', parentCode: null },
  { code: '31', name: 'حساب‌های پرداختنی', level: 'KOL', nature: 'CREDIT', parentCode: '3' },
  { code: '3101', name: 'تأمین‌کنندگان', level: 'MOIN', nature: 'CREDIT', parentCode: '31', systemKey: 'AP_SUPPLIERS' },
  { code: '3102', name: 'چک‌های پرداختنی', level: 'MOIN', nature: 'CREDIT', parentCode: '31' },
  { code: '32', name: 'مالیات و عوارض پرداختنی', level: 'KOL', nature: 'CREDIT', parentCode: '3' },
  { code: '3201', name: 'ارزش افزودهٔ پرداختنی', level: 'MOIN', nature: 'CREDIT', parentCode: '32', systemKey: 'VAT_PAYABLE' },

  // گروه ۴ — بدهی غیرجاری
  { code: '4', name: 'بدهی غیرجاری', level: 'GROUP', nature: 'CREDIT', parentCode: null },
  { code: '41', name: 'تسهیلات بلندمدت', level: 'KOL', nature: 'CREDIT', parentCode: '4' },
  { code: '4101', name: 'وام‌های بلندمدت', level: 'MOIN', nature: 'CREDIT', parentCode: '41' },

  // گروه ۵ — حقوق مالکانه
  { code: '5', name: 'حقوق مالکانه', level: 'GROUP', nature: 'CREDIT', parentCode: null },
  { code: '51', name: 'سرمایه', level: 'KOL', nature: 'CREDIT', parentCode: '5' },
  { code: '5101', name: 'سرمایهٔ ثبت‌شده', level: 'MOIN', nature: 'CREDIT', parentCode: '51' },
  { code: '52', name: 'سود (زیان) انباشته', level: 'KOL', nature: 'CREDIT', parentCode: '5' },
  { code: '5201', name: 'سود (زیان) انباشته', level: 'MOIN', nature: 'CREDIT', parentCode: '52', systemKey: 'RETAINED_EARNINGS' },

  // گروه ۶ — درآمد و هزینه
  { code: '6', name: 'درآمد و هزینه', level: 'GROUP', nature: 'CREDIT', parentCode: null },
  { code: '61', name: 'درآمد فروش', level: 'KOL', nature: 'CREDIT', parentCode: '6' },
  { code: '6101', name: 'فروش کالا', level: 'MOIN', nature: 'CREDIT', parentCode: '61', systemKey: 'SALES_REVENUE' },
  { code: '62', name: 'بهای تمام‌شدهٔ کالای فروش‌رفته', level: 'KOL', nature: 'DEBIT', parentCode: '6' },
  { code: '6201', name: 'بهای تمام‌شدهٔ کالای فروش‌رفته', level: 'MOIN', nature: 'DEBIT', parentCode: '62', systemKey: 'COGS' },
  { code: '63', name: 'هزینه‌های عملیاتی', level: 'KOL', nature: 'DEBIT', parentCode: '6' },
  { code: '6301', name: 'هزینهٔ حقوق و دستمزد', level: 'MOIN', nature: 'DEBIT', parentCode: '63' },
  { code: '6302', name: 'هزینهٔ اجاره', level: 'MOIN', nature: 'DEBIT', parentCode: '63' },
]
