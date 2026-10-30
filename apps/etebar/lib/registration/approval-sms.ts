/**
 * پیامک‌های تأیید/رد ثبت‌نام خارج از فهرست پرسنل.
 * registration-v2 کارت ۰۷ · PACK.md پاسخ سعید سؤال ۱.
 *
 * متغیرهای محیطی (SMS.ir verify template):
 *   ETEBAR_SMS_REGISTRATION_REJECTED_TEMPLATE_ID — پس از رد ثبت‌نام
 *   ETEBAR_SMS_REGISTRATION_APPROVED_TEMPLATE_ID — پس از تأیید ثبت‌نام
 *
 * رفتار کلیدی:
 *  - اگر قالب تنظیم نشده: یک خط لاگ «unset — skip» و خروج (بدون خطا).
 *  - اگر پروایدر خطا داد: catch + log — پاسخ API تغییر نمی‌کند.
 *  - آتش‌و‌فراموش (fire-and-forget): call-site `void` می‌کند.
 */
import { createAppSMSProvider } from '@atlas/sms'

// ── param builders (pure — unit-testable) ────────────────────────────────

/**
 * پارامترهای قالب رد ثبت‌نام.
 * متن نمونه: «#NAME# گرامی، ثبت نام شما تایید نشد، برای اطلاعات بیشتر
 * به پیشخوان سامانه #TENANT# مراجعه نمایید.»
 */
export function buildRegistrationRejectedParams(name: string, tenantName: string) {
  return [
    { name: 'NAME', value: name },
    { name: 'TENANT', value: tenantName },
  ]
}

/**
 * پارامترهای قالب تأیید ثبت‌نام.
 * متن نمونه: «#NAME# گرامی، ثبت نام شما در سامانه #TENANT# تأیید شد.
 * می‌توانید وارد سامانه شوید.»
 */
export function buildRegistrationApprovedParams(name: string, tenantName: string) {
  return [
    { name: 'NAME', value: name },
    { name: 'TENANT', value: tenantName },
  ]
}

// ── senders ──────────────────────────────────────────────────────────────

/**
 * پیامک رد ثبت‌نام — پس از اینکه مدیر `REJECT` زد.
 * call-site ضمانت می‌کند فقط روی transition واقعی صدا زده می‌شود.
 * ETEBAR_SMS_REGISTRATION_REJECTED_TEMPLATE_ID تنظیم نشده → یک خط لاگ و خروج.
 */
export async function sendRegistrationRejectedSMS(
  mobile: string,
  name: string,
  tenantName: string,
): Promise<void> {
  if (!mobile) return
  const templateId = process.env.ETEBAR_SMS_REGISTRATION_REJECTED_TEMPLATE_ID
  if (!templateId) {
    console.log('[approval-sms] ETEBAR_SMS_REGISTRATION_REJECTED_TEMPLATE_ID unset — skip rejected SMS')
    return
  }
  const provider = createAppSMSProvider('etebar')
  if (!provider?.sendVerify) {
    console.log('[approval-sms] SMS provider missing sendVerify — skip rejected SMS')
    return
  }
  try {
    await provider.sendVerify({
      mobile,
      templateId: Number(templateId),
      parameters: buildRegistrationRejectedParams(name, tenantName),
    })
  } catch (err) {
    console.error('[approval-sms] rejected SMS failed:', err)
  }
}

/**
 * پیامک تأیید ثبت‌نام — پس از اینکه مدیر `APPROVE` زد.
 * call-site ضمانت می‌کند فقط روی transition واقعی صدا زده می‌شود.
 * ETEBAR_SMS_REGISTRATION_APPROVED_TEMPLATE_ID تنظیم نشده → یک خط لاگ و خروج.
 */
export async function sendRegistrationApprovedSMS(
  mobile: string,
  name: string,
  tenantName: string,
): Promise<void> {
  if (!mobile) return
  const templateId = process.env.ETEBAR_SMS_REGISTRATION_APPROVED_TEMPLATE_ID
  if (!templateId) {
    console.log('[approval-sms] ETEBAR_SMS_REGISTRATION_APPROVED_TEMPLATE_ID unset — skip approved SMS')
    return
  }
  const provider = createAppSMSProvider('etebar')
  if (!provider?.sendVerify) {
    console.log('[approval-sms] SMS provider missing sendVerify — skip approved SMS')
    return
  }
  try {
    await provider.sendVerify({
      mobile,
      templateId: Number(templateId),
      parameters: buildRegistrationApprovedParams(name, tenantName),
    })
  } catch (err) {
    console.error('[approval-sms] approved SMS failed:', err)
  }
}
