// فاز ۲۷ کارت ۲۴ (Q36=الف) — منطق خالص «تکمیل سریال ناتمام».
//
// 🔴 قرارداد این کارت در یک جمله: تکمیل سریال **فقط ردیف `ProductBatch`** را
// می‌نویسد — `batchNo` = سریال واقعی، `isUnknown = false`، و یک خط ممیزی فارسی به
// `note`. هیچ‌وقت `InvoiceItem.batchId` بازنویسی نمی‌شود، هیچ‌وقت قیمت دوباره
// محاسبه نمی‌شود، هیچ‌وقت فاکتور باز نمی‌شود: «فاکتور از لحظهٔ فروش قطعی است»
// (Q36). بازنویسی `batchId` دقیقاً همان کاری است که این وعده را می‌شکند — به جای
// اصلاح همان ردیف، ردیف فاکتور را به یک پارتی دیگر وصل می‌کرد و سند فروش عوض می‌شد.
import { toJalaliDateTime } from '@atlas/persian-date'

export interface SerialValidationOk {
  ok: true
  batchNo: string
}
export interface SerialValidationFail {
  ok: false
  status: number
  message: string
}
export type SerialValidation = SerialValidationOk | SerialValidationFail

/** حداکثر طول سریال — هم‌تراز با `batchNo` تولیدی کارت ۰۷، با حاشیهٔ راحت. */
export const MAX_SERIAL_LENGTH = 120

/**
 * سریالی که اپراتور تایپ می‌کند. فاصله‌های دو سر حذف می‌شود (کپی‌پیست از بارکدخوان
 * و از اکسل تقریباً همیشه فاصله یا newline همراه دارد) ولی هیچ نرمال‌سازی دیگری
 * انجام نمی‌شود: سریال یک رشتهٔ چاپ‌شده روی جعبه است و «اصلاح»کردنش (حروف بزرگ،
 * تبدیل رقم فارسی) یعنی چیزی در پایگاه‌داده بنشیند که روی جعبه نیست.
 */
export function validateSerial(raw: unknown): SerialValidation {
  if (typeof raw !== 'string') {
    return { ok: false, status: 422, message: 'شمارهٔ سریال باید متن باشد' }
  }
  const batchNo = raw.trim()
  if (batchNo.length === 0) {
    return { ok: false, status: 422, message: 'شمارهٔ سریال را وارد کنید' }
  }
  if (batchNo.length > MAX_SERIAL_LENGTH) {
    return {
      ok: false,
      status: 422,
      message: `شمارهٔ سریال نباید بیش از ${MAX_SERIAL_LENGTH} نویسه باشد`,
    }
  }
  return { ok: true, batchNo }
}

/**
 * خط ممیزی فارسی که به `note` اضافه می‌شود. یادداشت قبلی **حفظ** می‌شود و خط تازه
 * زیرش می‌نشیند — یادداشت کارت ۲۰ («سریال نامعلوم، فاکتور فلان») تنها جایی است که
 * می‌گوید این ردیف از کجا آمده؛ پاک‌کردنش یعنی از دست‌دادن ردپا.
 */
export function appendCompletionNote(
  previousNote: string | null | undefined,
  userName: string,
  at: Date,
): string {
  const line = `تکمیل سریال توسط ${userName || 'کاربر نامشخص'} در ${toJalaliDateTime(at)}`
  const prev = (previousNote ?? '').trim()
  return prev.length > 0 ? `${prev}\n${line}` : line
}
