// اسلاگ مقاله — یکتا فقط در دامنه‌ی همان پروفایل (@@unique([profileId, slug]))، نه
// سراسری؛ دو وکیل می‌توانند مقاله‌ای با اسلاگ یکسان داشته باشند چون مسیر نهایی
// /vakil/[slug]/[postSlug] است. slugifyPersianName از lib/resume/slug.ts می‌آید —
// همان الگوریتم برای اسلاگ پروفایل، بدون تکرار.
import { db } from '@/lib/db'
import { slugifyPersianName } from '@/lib/resume/slug'

/** اگر اسلاگ پایه در همان پروفایل تکراری بود، عدد تمایزدهنده اضافه می‌کند (۲، ۳، ...) */
export async function generateUniquePostSlug(
  profileId: string,
  title: string,
  excludePostId?: string
): Promise<string> {
  const base = slugifyPersianName(title) || 'مقاله'
  let candidate = base
  let n = 2
  while (true) {
    const conflict = await db.lawyerPost.findFirst({
      where: {
        profileId,
        slug: candidate,
        ...(excludePostId ? { id: { not: excludePostId } } : {}),
      },
      select: { id: true },
    })
    if (!conflict) return candidate
    candidate = `${base}-${n}`
    n += 1
  }
}
