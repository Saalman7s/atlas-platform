// فاز ۲۴ گام ۱ / کارت ۲ — نسخهٔ «تولیدی» درخت پیش‌فرض.
//
// همان پایهٔ «بازرگانی» (دریافتنی/پرداختنی تجاری ریزتر) + سرفصل‌های تولید که بند «مهم»
// ۲ کارت ۲ صریح خواسته: مواد اولیه، کار در جریان ساخت، کالای ساخته‌شده، سربار جذب‌شده و
// انحرافات — همان چیزی که `Recipe`/`ProductionOrder` امروز در بازار تولید می‌کند، پس
// اگر تولیدی این‌ها را نداشت با «فروشگاهی + دو سرفصل» فرقی نمی‌کرد.
import type { DefaultAccountSeed } from '../types'

export const manufacturingAccounts: DefaultAccountSeed[] = [
  // گروه ۱ — دارایی جاری
  { code: '1', name: 'دارایی جاری', level: 'GROUP', nature: 'DEBIT', parentCode: null },
  { code: '11', name: 'موجودی نقد و بانک', level: 'KOL', nature: 'DEBIT', parentCode: '1' },
  { code: '1101', name: 'صندوق', level: 'MOIN', nature: 'DEBIT', parentCode: '11', systemKey: 'CASH' },
  { code: '1102', name: 'بانک', level: 'MOIN', nature: 'DEBIT', parentCode: '11', systemKey: 'BANK' },
  { code: '12', name: 'حساب‌های دریافتنی تجاری', level: 'KOL', nature: 'DEBIT', parentCode: '1' },
  { code: '1201', name: 'مشتریان', level: 'MOIN', nature: 'DEBIT', parentCode: '12', systemKey: 'AR_CUSTOMERS' },
  { code: '1202', name: 'اسناد دریافتنی تجاری', level: 'MOIN', nature: 'DEBIT', parentCode: '12' },
  { code: '1203', name: 'پیش‌پرداخت به تأمین‌کنندگان', level: 'MOIN', nature: 'DEBIT', parentCode: '12' },
  { code: '13', name: 'موجودی کالا', level: 'KOL', nature: 'DEBIT', parentCode: '1' },
  { code: '1301', name: 'موجودی مواد اولیه', level: 'MOIN', nature: 'DEBIT', parentCode: '13', systemKey: 'RAW_MATERIALS_INVENTORY' },
  { code: '1302', name: 'موجودی کار در جریان ساخت', level: 'MOIN', nature: 'DEBIT', parentCode: '13', systemKey: 'WIP_INVENTORY' },
  { code: '1303', name: 'موجودی کالای ساخته‌شده', level: 'MOIN', nature: 'DEBIT', parentCode: '13', systemKey: 'INVENTORY' },
  { code: '1304', name: 'موجودی ملزومات و قطعات یدکی', level: 'MOIN', nature: 'DEBIT', parentCode: '13' },

  // گروه ۲ — دارایی غیرجاری
  { code: '2', name: 'دارایی غیرجاری', level: 'GROUP', nature: 'DEBIT', parentCode: null },
  { code: '21', name: 'دارایی ثابت مشهود', level: 'KOL', nature: 'DEBIT', parentCode: '2' },
  { code: '2101', name: 'ماشین‌آلات و تجهیزات تولید', level: 'MOIN', nature: 'DEBIT', parentCode: '21' },
  { code: '2102', name: 'استهلاک انباشتهٔ ماشین‌آلات', level: 'MOIN', nature: 'CREDIT', parentCode: '21' },

  // گروه ۳ — بدهی جاری
  { code: '3', name: 'بدهی جاری', level: 'GROUP', nature: 'CREDIT', parentCode: null },
  { code: '31', name: 'حساب‌های پرداختنی تجاری', level: 'KOL', nature: 'CREDIT', parentCode: '3' },
  { code: '3101', name: 'تأمین‌کنندگان مواد اولیه', level: 'MOIN', nature: 'CREDIT', parentCode: '31', systemKey: 'AP_SUPPLIERS' },
  { code: '3102', name: 'اسناد پرداختنی تجاری', level: 'MOIN', nature: 'CREDIT', parentCode: '31' },
  { code: '3103', name: 'پیش‌دریافت از مشتریان', level: 'MOIN', nature: 'CREDIT', parentCode: '31' },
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
  { code: '6101', name: 'فروش کالای ساخته‌شده', level: 'MOIN', nature: 'CREDIT', parentCode: '61', systemKey: 'SALES_REVENUE' },
  { code: '6102', name: 'تخفیفات نقدی فروش', level: 'MOIN', nature: 'DEBIT', parentCode: '61' },
  { code: '6103', name: 'برگشت از فروش و تخفیفات', level: 'MOIN', nature: 'DEBIT', parentCode: '61' },
  { code: '62', name: 'بهای تمام‌شدهٔ کالای فروش‌رفته', level: 'KOL', nature: 'DEBIT', parentCode: '6' },
  { code: '6201', name: 'بهای تمام‌شدهٔ کالای فروش‌رفته', level: 'MOIN', nature: 'DEBIT', parentCode: '62', systemKey: 'COGS' },
  { code: '63', name: 'هزینه‌های عملیاتی', level: 'KOL', nature: 'DEBIT', parentCode: '6' },
  { code: '6301', name: 'هزینهٔ حقوق و دستمزد', level: 'MOIN', nature: 'DEBIT', parentCode: '63' },
  { code: '6302', name: 'هزینهٔ اجاره', level: 'MOIN', nature: 'DEBIT', parentCode: '63' },
  { code: '64', name: 'هزینه‌های ساخت', level: 'KOL', nature: 'DEBIT', parentCode: '6' },
  { code: '6401', name: 'سربار جذب‌شدهٔ تولید', level: 'MOIN', nature: 'DEBIT', parentCode: '64', systemKey: 'OVERHEAD_ABSORBED' },
  { code: '6402', name: 'انحراف نرخ مواد', level: 'MOIN', nature: 'DEBIT', parentCode: '64' },
  { code: '6403', name: 'انحراف بازده (کارایی) تولید', level: 'MOIN', nature: 'DEBIT', parentCode: '64' },
]
