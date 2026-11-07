/**
 * پیامک‌های خرید سهام — قالب ۱ (پرداخت موفق، در انتظار تأیید) و قالب ۲ (تأیید عضویت / اعمال فوری).
 * ETB-M5 کارت ۳ · SHAREHOLDER_REGISTER.md §۴/§۶.
 *
 * متغیرهای محیطی (SMS.ir verify template):
 *   ETEBAR_SMS_SHARE_PAID_TEMPLATE_ID     — قالب ۱ (بعد از پرداخت موفق سهامدار جدید)
 *   ETEBAR_SMS_SHARE_APPROVED_TEMPLATE_ID — قالب ۲ (بعد از تأیید مدیر یا اعمال فوری سهامدار قدیمی)
 *
 * رفتار کلیدی:
 *  - اگر قالب تنظیم نشده: یک خط لاگ «unset — skip» و خروج (بدون خطا به کاربر / webhook).
 *  - اگر پروایدر خطا داد: catch + log — redirect یا پاسخ API تغییر نمی‌کند.
 *  - ایمنی تکرار (idempotency): مسئولیتِ «فقط روی transition واقعی صدا بزن» با call-site است.
 *    payment-callback: فقط وقتی outcome از PROCESSABLE → جدید تغییر کرد.
 *    approve: فقط وقتی db.$transaction موفق شد (compare-and-set روی وضعیت AWAITING_APPROVAL).
 */
import { createAppSMSProvider } from '@atlas/sms'

// ── param builders (pure — unit-testable) ────────────────────────────────

/**
 * پارامترهای قالب SMS.ir «پرداخت موفق — در انتظار تأیید».
 * متن قالب: «#NAME# گرامی، پرداخت #AMOUNT# ریال برای خرید #QUANTITY# سهم تعاونی دریافت شد.
 * پس از بررسی و تأیید، نتیجه پیامک می‌شود.»
 * نام متغیرها دقیقاً همین‌هاست؛ سعید باید در پنل SMS.ir همین نام‌ها را ثبت کند.
 */
export function buildSharePaidParams(name: string, amount: string, quantity: string) {
  return [
    { name: 'NAME', value: name },
    { name: 'AMOUNT', value: amount },
    { name: 'QUANTITY', value: quantity },
  ]
}

/**
 * پارامترهای قالب SMS.ir «تأیید خرید سهم / اعمال فوری».
 * متن قالب: «#NAME# گرامی، خرید #QUANTITY# سهم شما تأیید شد. موجودی سهام: #TOTAL# سهم،
 * شماره عضویت: #MEMBERSHIP#.»
 * نام متغیرها دقیقاً همین‌هاست؛ سعید باید در پنل SMS.ir همین نام‌ها را ثبت کند.
 */
export function buildShareApprovedParams(name: string, quantity: string, total: string, membership: string) {
  return [
    { name: 'NAME', value: name },
    { name: 'QUANTITY', value: quantity },
    { name: 'TOTAL', value: total },
    { name: 'MEMBERSHIP', value: membership },
  ]
}

// ── senders ──────────────────────────────────────────────────────────────

/**
 * قالب ۱ — بعد از پرداخت موفق سهامدار جدید که وارد AWAITING_APPROVAL شد.
 * call-site ضمانت می‌کند که فقط یک بار (روی transition واقعی) صدا زده می‌شود.
 * ETEBAR_SMS_SHARE_PAID_TEMPLATE_ID تنظیم نشده → یک خط لاگ و خروج.
 */
export async function sendSharePaidSMS(mobile: string, name: string, amountRial: number, quantity: number): Promise<void> {
  if (!mobile) return
  const templateId = process.env.ETEBAR_SMS_SHARE_PAID_TEMPLATE_ID
  if (!templateId) {
    console.log('[purchase-sms] ETEBAR_SMS_SHARE_PAID_TEMPLATE_ID unset — skip paid SMS')
    return
  }
  const provider = createAppSMSProvider('etebar')
  if (!provider?.sendVerify) {
    console.log('[purchase-sms] SMS provider missing sendVerify — skip paid SMS')
    return
  }
  try {
    await provider.sendVerify({
      mobile,
      templateId: Number(templateId),
      parameters: buildSharePaidParams(name, String(amountRial), String(quantity)),
    })
  } catch (err) {
    console.error('[purchase-sms] paid SMS failed:', err)
  }
}

/**
 * قالب ۲ — بعد از تأیید مدیر (approve) یا اعمال فوری سهامدار قدیمی (PAID در callback).
 * برای هر دو مسیر فقط این یک پیامک ارسال می‌شود (نه پیامک ۱ سپس ۲).
 * call-site ضمانت می‌کند که فقط یک بار (روی transition واقعی) صدا زده می‌شود.
 * ETEBAR_SMS_SHARE_APPROVED_TEMPLATE_ID تنظیم نشده → یک خط لاگ و خروج.
 */
export async function sendShareApprovedSMS(
  mobile: string,
  name: string,
  quantity: number,
  total: number,
  membership: string,
): Promise<void> {
  if (!mobile) return
  const templateId = process.env.ETEBAR_SMS_SHARE_APPROVED_TEMPLATE_ID
  if (!templateId) {
    console.log('[purchase-sms] ETEBAR_SMS_SHARE_APPROVED_TEMPLATE_ID unset — skip approved SMS')
    return
  }
  const provider = createAppSMSProvider('etebar')
  if (!provider?.sendVerify) {
    console.log('[purchase-sms] SMS provider missing sendVerify — skip approved SMS')
    return
  }
  try {
    await provider.sendVerify({
      mobile,
      templateId: Number(templateId),
      parameters: buildShareApprovedParams(name, String(quantity), String(total), membership),
    })
  } catch (err) {
    console.error('[purchase-sms] approved SMS failed:', err)
  }
}
