// اسلاگ رزومه — مسیری روی /vakil/<اسلاگ>، نام فارسی + عدد تمایزدهنده در تکرار.
// رجوع به PROJECT_CONTEXT §۹ تصمیم ۶ و docs/vakil-yar/features/RESUME_SEO.md.
import { db } from '@/lib/db'

export function slugifyPersianName(fullName: string): string {
  return fullName
    .trim()
    .replace(/[‌\s]+/g, '-') // فاصله و نیم‌فاصله → خط تیره
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
}

/** اگر اسلاگ پایه تکراری بود، عدد تمایزدهنده اضافه می‌کند (۲، ۳، ...) */
export async function generateUniqueProfileSlug(fullName: string): Promise<string> {
  const base = slugifyPersianName(fullName) || 'وکیل'
  let candidate = base
  let n = 2
  while (await db.lawyerProfile.findUnique({ where: { slug: candidate } })) {
    candidate = `${base}-${n}`
    n += 1
  }
  return candidate
}
