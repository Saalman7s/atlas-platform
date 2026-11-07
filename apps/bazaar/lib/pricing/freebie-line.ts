// فاز ۱۹ پ۳ — قلم اشانتیونِ مشتری: قیمت صفر روی فاکتور فروش، بهایش دست‌نخورده.
//
// چرا این تابع وجود دارد: ق۱۱ پک اندازه گرفت که قیمت یک قلم امروز به‌هیچ‌وجه با درخواست
// صفر نمی‌شود — `app/api/invoices/route.ts` قیمت را همیشه از خودِ محصول می‌خواند و بدنهٔ
// درخواست هیچ فیلد قیمتی ندارد. ورودی تازه یک **boolean** در سطح هر قلم سبد است، نه یک
// فیلد قیمت آزاد — یک فیلد قیمت دستی روی قلمِ فروش دقیقاً همان حفرهٔ کنترل قیمتی است که
// گیت تخفیف دستی مدیر (`requireAdmin`-gated) برایش ساخته شده.
//
// ق۱۰ پک: صفرِ صریح (اینجا: اشانتیون) یک قیمتِ **شناخته‌شده** است، نه «قیمت نامعلوم» —
// به همین دلیل `resolveInvoiceItemCost`ی که این قلم فراخوانی می‌کند دست‌نخورده می‌ماند؛
// این فایل فقط چهار فیلدِ **قیمتی** (unitPrice/lineTotal/discountAmount/discountLabel) و
// واجد شرایط طرحِ شریک (planEligible) را بازنویسی می‌کند، هرگز purchaseUnitCost را —
// صفرکردن بهای تمام‌شده هم باعث می‌شد اشانتیون برای کسب‌وکار در هر گزارشی رایگان بنماید
// («بهایش از موجودی کم می‌شود»، docs/bazaar/features/inventory-discrepancy.md §۵ پ۳).

/** فیلدهای محاسبه‌شدهٔ معمول یک قلم فاکتور، پیش از اعمال قاعدهٔ اشانتیون. */
export interface InvoiceLineBeforeFreebie {
  unitPrice: number
  lineTotal: number
  discountAmount: number
  discountLabel: string | null
  /** پایهٔ مشمول طرح شریک — فقط اقلام دارای تخفیف واقعی. */
  planEligible: boolean
  /** بهای تمام‌شدهٔ اسنپ‌شات‌شده (`resolveInvoiceItemCost`) — همیشه دست‌نخورده می‌ماند. */
  purchaseUnitCost: number
}

export interface InvoiceLineResolved extends InvoiceLineBeforeFreebie {
  isFreebie: boolean
}

/**
 * قاعدهٔ اشانتیون را روی یک قلم اعمال می‌کند. اگر `isFreebie` نباشد، فیلدهای محاسبه‌شده
 * بدون تغییر عبور می‌کنند؛ اگر باشد، چهار فیلد قیمتی صفر و `planEligible` نادرست می‌شود —
 * قلمی با مبلغ کل صفر پایهٔ تخفیف‌پذیری ندارد و نباید وارد `planEligibleBase` یا سهم
 * مصرفیِ شرکت پشتیبان شود (کارت ۱۷، بند «سهم شرکت پشتیبان»).
 */
export function resolveFreebieLine(
  isFreebie: boolean,
  computed: InvoiceLineBeforeFreebie,
): InvoiceLineResolved {
  if (!isFreebie) {
    return { ...computed, isFreebie: false }
  }
  return {
    unitPrice: 0,
    lineTotal: 0,
    discountAmount: 0,
    discountLabel: null,
    planEligible: false,
    purchaseUnitCost: computed.purchaseUnitCost,
    isFreebie: true,
  }
}

/**
 * آیا سبد حداقل یک قلم اشانتیون دارد؟ — برای گیتِ نقش، پیش از اینکه هیچ قلمی محاسبه شود.
 */
export function requestHasFreebieLine(items: ReadonlyArray<{ isFreebie?: boolean | null }>): boolean {
  return items.some((item) => Boolean(item.isFreebie))
}

/**
 * ثبت قلم اشانتیون فقط با نقش مدیر (`ADMIN`/`SUPER_ADMIN`) ممکن است — همان گیتی که
 * تخفیف دستی روی فاکتور دارد (`app/api/invoices/route.ts`، بند «اعمال تخفیف دستی»).
 * اشانتیون هم یک تغییر قیمت است؛ «اپراتور نتواند قیمت را تغییر دهد» یک تصمیم تثبیت‌شدهٔ
 * فاز ۶ است (users-and-permissions)، نه چیزی که این کارت دوباره تصمیم بگیرد.
 */
export function canSubmitFreebieLines(
  items: ReadonlyArray<{ isFreebie?: boolean | null }>,
  isManager: boolean,
): boolean {
  return isManager || !requestHasFreebieLine(items)
}
