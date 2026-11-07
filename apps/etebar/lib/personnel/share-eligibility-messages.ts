import type { ShareEligibilityReason } from './share-eligibility'
import { DEFAULT_TENANT_NAME } from '../organization/tenant-name-constants'

/** پیام فارسی هر دلیل رد خرید سهم — جدول §۷.۵ سند IDENTITY_VERIFICATION.md */
export function shareEligibilityMessage(
  reason: ShareEligibilityReason,
  tenantName: string = DEFAULT_TENANT_NAME,
): string {
  switch (reason) {
    case 'NOT_IN_LATEST_ROSTER':
      return 'خرید سهم فقط برای کارکنان حاضر در آخرین لیست شرکت امکان‌پذیر است.'
    case 'ABSENT':
      return 'طبق آخرین لیست کارکنان، وضعیت شما «غیبت» ثبت شده است. پس از رفع وضعیت در لیست بعدی، امکان خرید فراهم می‌شود.'
    case 'PROFILE_INCOMPLETE':
      return 'برای خرید سهم ابتدا باید اطلاعات عضویت خود را تکمیل کنید.'
    case 'IDENTITY_UNVERIFIED':
      return 'برای خرید سهم ابتدا احراز هویت کنید.'
    case 'IDENTITY_NEEDS_REVIEW':
      return `اطلاعات شما در حال بررسی توسط ${tenantName} است.`
    case 'PROFILE_NOT_CONFIRMED':
      return 'پیش از پرداخت، اطلاعات خود را مرور و تأیید کنید.'
  }
}
