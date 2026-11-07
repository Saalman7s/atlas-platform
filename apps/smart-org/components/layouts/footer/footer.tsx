// Source: apps/mizban/components/layouts/footer/footer.tsx — همان الگو، با
// `Footer` ی `@atlas/ui` (نه fork محلی مثل apps/vakil-yar که همان markup را
// دوباره نوشته).
//
// نام محصول هاردکد نیست (ت۱، `config/branding.ts`). nav عمداً خالی است: سه
// لینکِ «داشبورد/تنظیمات/پشتیبانی» ی میزبان در این اپ `<span>` ی بی‌مقصد بودند
// و یک کنترلِ دروغین بدتر از نبودنش است.
// TODO: وقتی صفحه‌ی تنظیمات/پشتیبانی ساخته شد، به‌صورت <Link> اضافه شود.
//
// SMO-M36/B: Layout 4 این فوتر را (که تا امروز هیچ‌جا رندر نمی‌شد) داخل قاب
// محتوا، زیر هر صفحه‌ی غیرچت رندر می‌کند — همان جای
// vendor/metronic/.../demo4/components/footer.tsx (markup ی آن با `Footer` ی
// `@atlas/ui` یکی است). مسیر چت فوتر نمی‌گیرد: ارتفاعش مال گفتگوست.
'use client'

import { Footer as CoreFooter } from '@atlas/ui'
import { branding } from '@/config/branding'

export function Footer() {
  return <CoreFooter copyrightText={`${branding.name} — ${branding.tagline}`} />
}
