// فاز ۲۷ کارت ۰۷ (Q6=الف+ب): بعد از کارت ۰۱، `Category.skuPrefix`/`numericCode`
// nullable شدند — فقط «گروه‌های کددار» این دو را دارند. SKU و بارکد محلی یک کالا
// از نزدیک‌ترین نیای بالادستِ **کددار** می‌آیند، نه از دستهٔ خودِ کالا (که معمولاً
// برگ است — Q1=الف).
//
// زنجیرهٔ نیاکان را دوباره پیاده نمی‌کنیم — `loadAncestorChain` (کارت ۰۶،
// `lib/categories/load-chain.server.ts`) همان پیمایش «نزدیک‌ترین-اول» (خودِ دسته
// عضو نخست، ریشه آخر) را می‌سازد. select آن فایل فقط ستون‌های ارثی قیمت/تخفیف/
// مالیات را دارد، نه skuPrefix/numericCode — پس بعد از گرفتن ترتیب idها یک کوئری
// دوم (فقط برای این دو ستون + path) می‌زنیم. سه رفت‌وبرگشت به‌جای دو، ولی یک
// پیمایش واحد؛ ویرایش select همان فایل مال کارت ۰۶ است، نه این کارت.
//
// «اولین مقدارِ غیرخالی در ترتیب نزدیک‌ترین-اول» خودش منطق خالص است و این‌جا
// دوباره نوشته نمی‌شود — `pickNearestCodingAncestor` (همین پوشه، بدون پسوند
// `.server`) آن را نگه می‌دارد، دقیقاً همان مرز خالص/کوئری که کارت ۰۶ بین
// `path.ts` و `load-chain.server.ts` کشیده. این فایل فقط سیم‌کشیِ DB است.
import { db } from '@/lib/db'
import { loadAncestorChain } from '@/lib/categories/load-chain.server'
import { pickNearestCodingAncestor, type ResolvedCodingAncestor } from './pick-coding-ancestor'

export type { ResolvedCodingAncestor } from './pick-coding-ancestor'

const CODING_COLUMNS_SELECT = {
  id: true,
  path: true,
  skuPrefix: true,
  numericCode: true,
} as const

export interface CodingAncestors {
  skuPrefix: ResolvedCodingAncestor<string>
  numericCode: ResolvedCodingAncestor<number>
}

const NO_SKU_PREFIX_ANCESTOR = 'هیچ گروه بالادستی پیشوند SKU ندارد'
const NO_NUMERIC_CODE_ANCESTOR = 'هیچ گروه بالادستی کد عددی بارکد ندارد'

/**
 * `(organizationId, categoryId)` را به نزدیک‌ترین نیای کددار resolve می‌کند —
 * پیشوند SKU و کد عددی بارکد جدا جدا، چون ممکن است دو گرهٔ متفاوت باشند (مثلاً
 * گروه میانی فقط numericCode دارد و ریشه فقط skuPrefix). `categoryId` نامعتبر یا
 * بیرون از سازمان هم نتیجه‌اش «نیای کددار یافت نشد» است، نه throw.
 */
export async function resolveCodingAncestor(
  organizationId: string,
  categoryId: string,
): Promise<CodingAncestors> {
  const notFound: CodingAncestors = {
    skuPrefix: { ok: false, error: NO_SKU_PREFIX_ANCESTOR },
    numericCode: { ok: false, error: NO_NUMERIC_CODE_ANCESTOR },
  }

  // ترتیب idها را از پیمایش مشترک می‌گیریم (کارت ۰۶) — نزدیک‌ترین-اول.
  const chain = await loadAncestorChain(organizationId, categoryId)
  if (chain.length === 0) return notFound

  const ids = chain.map((link) => link.id)
  const rows = await db.category.findMany({
    where: { id: { in: ids }, organizationId },
    select: CODING_COLUMNS_SELECT,
  })
  const byId = new Map(rows.map((row) => [row.id, row]))

  // همان ترتیب نزدیک‌ترین-اول را نگه می‌داریم؛ ردیفی که در این کوئری یافت نشد
  // (مثلاً حذف هم‌زمان) value اش undefined می‌ماند و picker رد می‌شود.
  const skuPrefixChain = ids.map((id) => ({ id, path: byId.get(id)?.path ?? '', value: byId.get(id)?.skuPrefix }))
  const numericCodeChain = ids.map((id) => ({ id, path: byId.get(id)?.path ?? '', value: byId.get(id)?.numericCode }))

  return {
    skuPrefix: pickNearestCodingAncestor(skuPrefixChain, NO_SKU_PREFIX_ANCESTOR),
    numericCode: pickNearestCodingAncestor(numericCodeChain, NO_NUMERIC_CODE_ANCESTOR),
  }
}
