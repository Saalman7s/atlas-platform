// نقطه‌ی واحد import برای گیت کنسول — کارت ۲۸ از همین فایل می‌خواند.
import { NextResponse } from 'next/server'

export * from './gate'
export * from './device'
export * from './token'
export * from './csrf'
export * from './rate-limit'
export * from './otp'
export * from './capabilities'

/** پاسخ ۴۰۴ یک‌شکل برای هر رد دسترسی کنسول — کد وضعیت هرگز ۴۰۱/۴۰۳ نیست */
export function consoleNotFound() {
  return NextResponse.json({ success: false, error: 'یافت نشد' }, { status: 404 })
}
