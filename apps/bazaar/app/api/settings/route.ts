// فاز ۱۵: تنظیمات فروشگاه — خواندن برای همه (منو و صفحهٔ فروش به فلگ ماژول‌ها نیاز
// دارند)، نوشتن فقط برای مدیر.
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError, requireAdmin, requireOrgId, requireSession } from '@/lib/api-helpers'
import { STORE_SETTINGS_SELECT, toStoreSettings } from '@/lib/store-settings'
import { assertLeafCategory } from '@/lib/categories/leaf.server'

export async function GET() {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const organizationId = await getOrgFilter(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const org = await db.organization.findUnique({
    where: { id: organizationId },
    select: STORE_SETTINGS_SELECT,
  })
  if (!org) return jsonError('سازمان یافت نشد', 404)

  return NextResponse.json({ success: true, data: toStoreSettings(org) })
}

// رشته‌های خالی از فرم به null تبدیل می‌شوند — وگرنه «نام نمایشی» با یک رشتهٔ خالی پر
// می‌شد و storeTitle() به‌جای نام سازمان، هیچ برنمی‌گرداند.
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => (v === '' ? null : v))
    .nullable()
    .optional()

const settingsUpdateSchema = z.object({
  storeDisplayName: optionalText(120),
  storePhone: optionalText(40),
  storeAddress: optionalText(300),
  receiptFooter: optionalText(300),
  receiptLogoUrl: optionalText(4000),
  featureSponsor: z.boolean().optional(),
  featureExhibition: z.boolean().optional(),
  featureCapital: z.boolean().optional(),
  featureAccounting: z.boolean().optional(),
  featureFixedAssets: z.boolean().optional(),
  // فاز ۲۴ / ت۱۴-ب — پرچم نمایشی مرکز هزینه به‌عنوان تفصیلی
  showCostCenterAsSubsidiary: z.boolean().optional(),
  // کارت ۰۴ ریال — نمایش تومان به‌جای ریال (فقط نمایشی، ذخیره همیشه ریال است)
  displayTomanInsteadOfRial: z.boolean().optional(),
  // ⚠️ enum بسته است — مقدار نامعتبر ۴۰۰ می‌گیرد، نه coerce یا default
  tomanDisplayScope: z.enum(['INVOICE_AND_PRINT', 'WHOLE_APP']).optional(),
  // واحد ریال — max ×۱۰ شد چون card 02 مقادیر موجود را ×۱۰ کرد
  cashRoundingStep: z
    .number()
    .int('مضرب گرد کردن باید عدد صحیح باشد')
    .min(0, 'مضرب گرد کردن نمی‌تواند منفی باشد')
    .max(1000000, 'مضرب گرد کردن بیش از حد بزرگ است')
    .optional(),
  // ─── فاز ۱۷ بخش ج: قاعدهٔ قیمت فروش ────────────────────────────────────────
  // ⚠️ کف ضریب عمداً ۱ نیست بلکه ۰: ضریب زیر ۱۰۰٪ یعنی فروش زیر بهای تمام‌شده، که
  // برای تخلیهٔ انبار یک تصمیم واقعی است. جلویش گرفته نمی‌شود، ولی سقف ۱۰۰۰٪ هست تا
  // یک صفر اضافه در تایپ، قیمت کل کاتالوگ را ده برابر نکند.
  pricingMarkupPercent: z
    .number()
    .int('ضریب باید عدد صحیح باشد (درصد)')
    .min(0, 'ضریب نمی‌تواند منفی باشد')
    .max(1000, 'ضریب بیش از حد بزرگ است — عدد به درصد وارد می‌شود، ۱۶۰ یعنی ۱.۶ برابر')
    .optional(),
  pricingThreshold: z
    .number()
    .int('آستانه باید عدد صحیح باشد')
    .min(0, 'آستانه نمی‌تواند منفی باشد')
    .optional(),
  // پلهٔ صفر یعنی «گرد نکن» — حالت معتبری است و در roundSellPrice مدیریت می‌شود
  pricingStepBelow: z
    .number()
    .int('پلهٔ گرد کردن باید عدد صحیح باشد')
    .min(0, 'پلهٔ گرد کردن نمی‌تواند منفی باشد')
    .optional(),
  pricingStepAtOrAbove: z
    .number()
    .int('پلهٔ گرد کردن باید عدد صحیح باشد')
    .min(0, 'پلهٔ گرد کردن نمی‌تواند منفی باشد')
    .optional(),
  // دورهٔ جاری: null یعنی «فروش عادی». رشتهٔ خالی هم به null تبدیل می‌شود چون
  // <select> مقدار خالی می‌فرستد.
  activeExhibitionId: z
    .string()
    .trim()
    .transform((v) => (v === '' ? null : v))
    .nullable()
    .optional(),
  // پیش‌فرض ثبت محصول — رشتهٔ خالی (مقدار خالیِ <select>) هم به null تبدیل می‌شود
  defaultCategoryId: z
    .string()
    .trim()
    .transform((v) => (v === '' ? null : v))
    .nullable()
    .optional(),
  defaultSupplierId: z
    .string()
    .trim()
    .transform((v) => (v === '' ? null : v))
    .nullable()
    .optional(),
  // ─── کارت ۱۷ فاز ۲۷ — ردیابی، سریال اجباری، هشدار انقضا، گروه افزودن سریع ────
  // Q37=الف: خاموش‌کردن featureTracing فقط نمایش را تغییر می‌دهد — هیچ داده‌ای پاک نمی‌شود
  featureTracing: z.boolean().optional(),
  serialMandatoryAtSale: z.boolean().optional(),
  expiryWarnDays: z
    .number()
    .int('تعداد روز هشدار انقضا باید عدد صحیح باشد')
    .min(1, 'تعداد روز هشدار انقضا باید حداقل ۱ باشد')
    .max(365, 'تعداد روز هشدار انقضا نمی‌تواند بیشتر از ۳۶۵ باشد')
    .optional(),
  // Q18=الف: گروه باید برگ باشد (Q1) — چک در PATCH handler انجام می‌شود
  quickAddCategoryId: z
    .string()
    .trim()
    .transform((v) => (v === '' ? null : v))
    .nullable()
    .optional(),
})

export async function PATCH(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny
  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return jsonError('بدنهٔ درخواست نامعتبر است', 400)
  }

  const parsed = settingsUpdateSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'دادهٔ نامعتبر', 422)

  // ⚠️ نمایشگاه باید مال همین سازمان باشد — بدون این چک، یک مدیر می‌توانست با فرستادن
  // شناسهٔ نمایشگاه سازمان دیگر، فاکتورهایش را به آن ببندد.
  if (parsed.data.activeExhibitionId) {
    const exhibition = await db.exhibition.findFirst({
      where: { id: parsed.data.activeExhibitionId, organizationId },
      select: { id: true },
    })
    if (!exhibition) return jsonError('نمایشگاه یافت نشد', 422)
  }

  // همان چک برای دسته‌بندی/تأمین‌کنندهٔ پیش‌فرض — باید مال همین سازمان باشند
  if (parsed.data.defaultCategoryId) {
    const category = await db.category.findFirst({
      where: { id: parsed.data.defaultCategoryId, organizationId },
      select: { id: true },
    })
    if (!category) return jsonError('دسته‌بندی یافت نشد', 422)
  }
  if (parsed.data.defaultSupplierId) {
    const supplier = await db.supplier.findFirst({
      where: { id: parsed.data.defaultSupplierId, organizationId },
      select: { id: true },
    })
    if (!supplier) return jsonError('تأمین‌کننده یافت نشد', 422)
  }

  // ⚠️ گروه افزودن سریع هایپرمارکت: باید مال همین سازمان باشد و گروه برگ باشد (Q18+Q1)
  if (parsed.data.quickAddCategoryId) {
    const leafError = await assertLeafCategory(organizationId, parsed.data.quickAddCategoryId)
    if (leafError) return jsonError(leafError, 422)
  }

  const org = await db.organization.update({
    where: { id: organizationId },
    data: parsed.data,
    select: STORE_SETTINGS_SELECT,
  })

  return NextResponse.json({ success: true, data: toStoreSettings(org) })
}
