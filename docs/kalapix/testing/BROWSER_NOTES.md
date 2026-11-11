---
app: kalapix
owner role: impl-tester
dev url/port: http://localhost:3011 (web, atlas-kalapix-dev) / API atlas-kalapix-api-dev :4020
updated: ۱۴۰۵/۰۸/۲۰
---

# دفترچهٔ تست مرورگری — kalapix

هر نکته حداکثر دو سطر، تاریخ‌دار، تازه‌ترین بالای همان بخش. لاگ خام اینجا کپی نشود.
وقتی این فایل از ۸KB رد شد، قدیمی‌ترین بخش را عیناً به `BROWSER_NOTES-archive.md`
منتقل کن و یک سطر اشاره‌گر جایش بگذار.

## ورود در dev

- ۱۴۰۵/۰۸/۲۱: `operator@kalapix.dev`/`operator123` از `DEV_LOGINS.md` روی این دیتابیس وجود ندارد («کاربر یافت نشد») — فقط ADMIN `saeed.redman@live.com`/`admin123kalapix` کار کرد؛ فرم: `#email`, `#password`, دکمه `button:has-text("ورود")` ⇒ ریدایرکت به `/dashboard`.

## selector های پایدار

- ۱۴۰۵/۰۸/۲۱: در `/missing-images` هر کارت یک `Input` با `placeholder="https://…"` (نقطه سه‌تایی یونیکد `…`، نه سه `.`) و دکمه‌ی `پیش‌نمایش` دارد؛ چند کارت هم‌زمان یعنی باید با `>> nth=N` مشخص کرد.
- ۱۴۰۵/۰۸/۲۱: دکمه‌های کارت: «پیش‌نمایش»، «ثبت تصویر»، «پیدا نشد» (بعد از ثبت: «تأیید»). پیام blob دقیقاً شامل substring `blob:`؛ پیام og:image نیافته شامل `صفحه‌ی وب`.

## داده‌ی seed

- ۱۴۰۵/۰۸/۲۱: بعد از KPX-M13 یک image روی یکی از بارکدهای seed (۶۲۶۰۰۰۰۰۰۰۳۳) باقی مانده بود و «۳ کالا» را به «۲ کالا» می‌شکست — پاکش با `DELETE FROM images WHERE barcode=...` قبل از هر wave جدید لازم است، نه فقط re-apply کردن SQL seed (که idempotent است و image را لمس نمی‌کند).
- ۱۴۰۵/۰۸/۲۰: seed حداقلی برای /missing-images با psql روی `atlas-postgres-dev`/`kalapix_db` (یک site `o2-market.ir` + ۳ محصول با بارکد `626000000001{1,2,3}` + `store_products`/`sync_statuses(status='synced')`) — SQL کامل در `docs/kalapix/testing/seed-missing-images.sql`، idempotent با `ON CONFLICT DO NOTHING` روی `sites.name` / `products(barcode,tenantId)` / `store_products(siteId,sku)`.
- ۱۴۰۵/۰۸/۲۱: این dev (پورت ۳۰۱۱) کاملاً خالی است: `/sites` «هنوز فروشگاهی اضافه نشده»، `/products` ۰ ردیف، `/missing-images` «کالای بدون تصویر یافت نشد» برای o2-market.ir. `ACCEPTANCE_TESTS.md` از ۴۵۴۸ ردیف `sync_statuses` می‌گوید یعنی این دیتابیس reset شده و دوباره seed/sync نشده — رفع آن کار impl-tester نیست.

## تله‌ها

- ۱۴۰۵/۰۸/۲۰: روی `/missing-images`، «پیش‌نمایش» سپس فورا «پیش‌نمایش» دوباره روی همان کارت (برای URL بعدی) با دکمه‌ی disable‌شده تایم‌اوت می‌کند — `urlFetchMutation.isPending` دکمه را قفل می‌کند؛ بعد از preview موفق مستقیم روی «ثبت تصویر» کلیک کن (auto-wait پلی‌رایت خودش صبر می‌کند)، برای URL بعدی از کارت دیگری استفاده کن، نه fill پشت‌سرهم روی همان input.
- ۱۴۰۵/۰۸/۲۰: کانتینر `atlas-kalapix-api-dev` به `example.com` اصلاً دسترسی شبکه ندارد (`curl` داخل کانتینر → `HTTP:000`) — پیام قرمز برای آن URL همیشه «اتصال به سایت تصویر ممکن نشد» است، نه پیام og:image-specific؛ برای تست آن مسیر از هاست در دسترس (مثل placehold.co) استفاده کن.
- ۱۴۰۵/۰۸/۲۱: گیت `flow-check.mjs --gate-only --port 3011` با docker-proxy (مثل barbari-demo/etebar) `ss` بدون root هیچ pid برنمی‌گرداند ⇒ همیشه exit 3؛ گیت دستی `git merge-base --is-ancestor <sha> HEAD` روی checkout مشترک (که با bind-mount داخل کانتینر هم یکی است) کافی است، فقط `--flows` اجرا شود.

## هشدار نادرست

-

## فایل‌های flows

- `docs/kalapix/testing/flows/wave-m14.json` — لاگین ADMIN + فیلتر جستجوی بارکد wpProductId=0 (باید «یافت نشد» بدهد) + «۳ کالا» و سه نام محصول (list+count) + «پیدا نشد» + پیام‌های قرمز blob/example.com + ذخیره‌ی URL با فاصله‌ی ابتدا/انتها (KPX-M14)، همه ok.
- `docs/kalapix/testing/flows/wave-m13.json` — لاگین ADMIN + ذخیره‌ی URL موفق روی کارت اول + پیام‌های قرمز blob/example.com روی کارت دوم + «پیدا نشد» روی کارت اول (بعد از seed) (KPX-M13)، همه ok.

## سابقه‌ی موج‌ها

<!-- یک سطر به ازای هر موج: تاریخ، موج، ok/failed، sha -->
- ۱۴۰۵/۰۸/۲۱ — KPX-M14 (366f3ccd) — گیت دستی (`merge-base --is-ancestor`) ok، همه‌ی ۶ فلوی wave-m14.json ok: بارکد wpProductId=0 مخفی، شمارش «۳ کالا» با فهرست، «پیدا نشد»، پیام‌های قرمز، ثبت URL با فاصله — بدون نوشتن روی ووکامرس.
- ۱۴۰۵/۰۸/۲۰ — KPX-M13 (a2a88843,1211638a,fe2c52c3) — گیت دستی ok، همه‌ی ۴ فلوی wave-m13.json ok (بعد از seed دستی)، ماتریس API ۷ حالت هم ok (جزئیات در گزارش impl-tester).
- ۱۴۰۵/۰۸/۲۱ — KPX-M13 (a2a88843,1211638a) — گیت دستی ok، login-admin ok، دو فلوی محصول‌محور FAILED به‌دلیل نبود داده (نه باگ کارت).
