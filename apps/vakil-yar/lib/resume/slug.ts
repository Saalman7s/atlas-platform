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

/**
 * Next.js/Turbopack گاهی segment داینامیک غیرلاتین (فارسی) را در generateMetadata درست
 * دیکود نمی‌کند و رشته‌ی خام percent-encoded را برمی‌گرداند. این تابع عمومی همان
 * fallback دفاعیِ app/vakil/[slug]/page.tsx (findProfileByRawOrDecodedSlug) را برای هر
 * lookup مشابه (پروفایل، مقاله، …) بدون تکرار منطق دیکود فراهم می‌کند. آن تابع خودش
 * دست‌نخورده می‌ماند (کد کار می‌کند)؛ این helper فقط برای مصرف‌کننده‌های جدید است.
 */
export async function resolveRawOrDecodedSlug<T>(
  lookup: (slug: string) => Promise<T | null>,
  slug: string
): Promise<T | null> {
  const direct = await lookup(slug)
  if (direct) return direct
  try {
    const decoded = decodeURIComponent(slug)
    if (decoded !== slug) return lookup(decoded)
  } catch {
    // slug نامعتبر برای decode — نادیده بگیر
  }
  return null
}
