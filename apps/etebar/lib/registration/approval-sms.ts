/**
 * پیامک‌های تأیید/رد ثبت‌نام خارج از فهرست پرسنل.
 * registration-v2 کارت ۰۷ · PACK.md پاسخ سعید سؤال ۱.
 *
 * شناسهٔ قالب (ETB-M28 کارت ۰۴) از `resolveTemplateId(purpose)` می‌آید — ردیف `SmsSetting` اگر
 * داشت وگرنه همان env قدیمی (`SMS_PURPOSE_ENV_TEMPLATE_KEYS` در `lib/constants/sms.ts`):
 *   REGISTRATION_REJECTED → ETEBAR_SMS_REGISTRATION_REJECTED_TEMPLATE_ID
 *   REGISTRATION_APPROVED → ETEBAR_SMS_REGISTRATION_APPROVED_TEMPLATE_ID
 * پروایدر از `resolveSmsProvider()` — ردیف DB با کلید یا fallback محیطی امروز، بدون تغییر.
 *
 * رفتار کلیدی:
 *  - اگر قالب تنظیم نشده (نه DB نه env): یک خط لاگ «unset — skip» و خروج (بدون خطا).
 *  - اگر پروایدر خطا داد: catch + log — پاسخ API تغییر نمی‌کند.
 *  - آتش‌و‌فراموش (fire-and-forget): call-site `void` می‌کند.
 */
import { resolveSmsProvider, resolveTemplateId } from '@/lib/sms/resolve'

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
  const templateId = await resolveTemplateId('REGISTRATION_REJECTED')
  if (!templateId) {
    console.log('[approval-sms] REGISTRATION_REJECTED template unset (DB and env) — skip rejected SMS')
    return
  }
  const provider = await resolveSmsProvider()
  if (!provider?.sendVerify) {
    console.log('[approval-sms] SMS provider missing sendVerify — skip rejected SMS')
    return
  }
  try {
    await provider.sendVerify({
      mobile,
      templateId,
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
  const templateId = await resolveTemplateId('REGISTRATION_APPROVED')
  if (!templateId) {
    console.log('[approval-sms] REGISTRATION_APPROVED template unset (DB and env) — skip approved SMS')
    return
  }
  const provider = await resolveSmsProvider()
  if (!provider?.sendVerify) {
    console.log('[approval-sms] SMS provider missing sendVerify — skip approved SMS')
    return
  }
  try {
    await provider.sendVerify({
      mobile,
      templateId,
      parameters: buildRegistrationApprovedParams(name, tenantName),
    })
  } catch (err) {
    console.error('[approval-sms] approved SMS failed:', err)
  }
}
