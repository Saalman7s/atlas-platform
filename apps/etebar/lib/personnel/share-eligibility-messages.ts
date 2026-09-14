import type { ShareEligibilityReason } from './share-eligibility'

/** پیام فارسی هر دلیل رد خرید سهم — جدول §۷.۵ سند IDENTITY_VERIFICATION.md */
export const SHARE_ELIGIBILITY_MESSAGES: Record<ShareEligibilityReason, string> = {
  NOT_IN_LATEST_ROSTER: 'خرید سهم فقط برای کارکنان حاضر در آخرین لیست شرکت امکان‌پذیر است.',
  ABSENT: 'طبق آخرین لیست کارکنان، وضعیت شما «غیبت» ثبت شده است. پس از رفع وضعیت در لیست بعدی، امکان خرید فراهم می‌شود.',
  PROFILE_INCOMPLETE: 'برای خرید سهم ابتدا باید اطلاعات عضویت خود را تکمیل کنید.',
  IDENTITY_UNVERIFIED: 'برای خرید سهم ابتدا احراز هویت کنید.',
  IDENTITY_NEEDS_REVIEW: 'اطلاعات شما در حال بررسی توسط واحد تعاون است.',
}
