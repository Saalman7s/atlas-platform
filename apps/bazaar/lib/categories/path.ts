// فاز ۲۷ کارت ۰۶ (docs/bazaar/tasks/phase-27/cards/06.md؛ استدلال کامل در
// SURVEY.md §۶ گزینهٔ B): توابع خالصِ مسیر ماتریالیزه — بدون کوئری، O(1).
//
// شکل `Category.path` (کارت ۰۱، migration `20261110000000_category_tree`):
// `/idA/idB/.../idSelf/` — زنجیرهٔ **idهای** نیاکان به‌ترتیب ریشه-اول، با idِ خودِ
// گره همیشه آخرین عضو (یک CHECK در دیتابیس همین را تضمین می‌کند:
// `path LIKE '%/' || id || '/'`). پس «نزدیک‌ترین» به یک گره — خودش — همیشه آخرِ
// آرایهٔ `parsePath` است؛ به همین دلیل این فایل همه‌جا می‌گوید «نزدیک‌ترین-آخر».
//
// چرا روی id نه slug/name: رنیم یک گروه هرگز path را بازنویسی نمی‌کند (SURVEY.md §۶).

/** پیشوند/پسوند جداکننده — `path` همیشه با همین شروع و پایان می‌یابد. */
const SEPARATOR = '/'

/**
 * `path` را به آرایهٔ idها می‌شکند — ریشه اول، idِ خودِ گره آخر (نزدیک‌ترین-آخر).
 * ورودی خالی/نامعتبر (نه با پیشوند/پسوند `/`) آرایهٔ خالی می‌دهد، نه throw —
 * فراخوان‌ها (مثل `loadAncestorChain`) با یک گرهٔ یافت‌نشده همین رفتار را می‌خواهند.
 */
export function parsePath(path: string): string[] {
  if (!path || !path.startsWith(SEPARATOR) || !path.endsWith(SEPARATOR)) return []
  return path.split(SEPARATOR).filter((segment) => segment.length > 0)
}

/** عمق گره از `path` — ریشه=۰، دقیقاً همان تعریف migration (کارت ۰۱). */
export function depthOf(path: string): number {
  const ids = parsePath(path)
  return ids.length === 0 ? 0 : ids.length - 1
}

/**
 * آیا `childPath` واقعاً (و نه خودش) زیرِ `ancestorPath` است؟ برای کوئریِ نسل
 * (`path: { startsWith }`) تطبیق Prisma است، ولی روی خودِ گره هم true برمی‌گرداند —
 * این تابع صریحاً «نسل راستین» را می‌خواهد، پس تساوی را رد می‌کند.
 */
export function isDescendantOf(childPath: string, ancestorPath: string): boolean {
  return childPath !== ancestorPath && childPath.startsWith(ancestorPath)
}

/**
 * جابه‌جایی گره‌ای با `nodePath` به زیرِ گرهٔ `newParentPath` حلقه می‌سازد؟
 *
 * فرمول دقیقاً SURVEY.md §۶ بند ۴ («Cycle protection…»): اگر مسیر والد تازه با مسیر
 * خودِ گره شروع شود، یعنی والد تازه یا خودِ گره است یا یکی از نوادگانش — در هر دو
 * حالت یک حلقه. تساوی رشته‌ای (`newParentPath === nodePath`) هم در `startsWith`
 * true می‌شود، پس «والد خودش» را هم بدون شرط جدا می‌گیرد.
 */
export function wouldCreateCycle(nodePath: string, newParentPath: string): boolean {
  return newParentPath.startsWith(nodePath)
}

/**
 * مسیر فرزند تازه زیرِ `parentPath` — `parentPath` باید با `/` تمام شود (ریشه هم
 * `'/'` با همین قاعده کار می‌کند؛ گره‌های بدون والد با `buildChildPath('/', id)`
 * دقیقاً خروجی migration یعنی `'/' + id + '/'` را می‌دهند).
 */
export function buildChildPath(parentPath: string, childId: string): string {
  const prefix = parentPath.endsWith(SEPARATOR) ? parentPath : `${parentPath}${SEPARATOR}`
  return `${prefix}${childId}${SEPARATOR}`
}
