// Source: apps/etebar/app/(auth)/login/actions.ts
//
// در etebar این فایل یک server action (`loginAction`) است که هیچ‌جا import نمی‌شود
// (سنجیده: تنها ارجاع، خودِ همین تعریف است) و رمز را به کلاینت برمی‌گرداند؛ تأیید
// اعتبار واقعی در provider «password» ی @atlas/auth انجام می‌شود، نه این‌جا. پس همان
// اعتبارسنجی به‌صورت یک ماژول هم‌مکان (قانون ۳) نگه داشته شد تا صفحه‌ی ورود پیش از
// signIn از آن استفاده کند — بی round-trip بی‌فایده‌ی سرور.
import { z } from 'zod'

export const loginSchema = z.object({
  phone: z
    .string()
    .trim()
    .regex(/^09\d{9}$/, 'شماره موبایل باید با ۰۹ شروع شود و ۱۱ رقم باشد'),
  password: z.string().min(1, 'رمز عبور را وارد کنید'),
})

export type LoginInput = z.infer<typeof loginSchema>

/** اولین پیام خطا، یا `null` اگر ورودی معتبر است. */
export function validateLoginInput(raw: { phone: string; password: string }): string | null {
  const parsed = loginSchema.safeParse(raw)
  return parsed.success ? null : (parsed.error.issues[0]?.message ?? 'ورودی نامعتبر است')
}
