# Core — نقشه‌راه (Roadmap)

> این سند وضعیت ابتکارات **مشترک بین چند اپ** (infra، UI مرکزی، Prisma/Next، ابزارها) را نشان می‌دهد — نه فیچرهای مختص یک اپ (برای آن‌ها، `docs/<app>/ROADMAP.md` را ببینید).

## ✅ تکمیل‌شده

| ابتکار | جزئیات | سند |
|---|---|---|
| ارتقای Prisma 6→7 + Next → 16.2.10 (همه‌ی ۵ اپ + ai-print-api) | driver adapter، `prisma.config.<app>.ts`، سیاست نسخه‌ی `"*"`، build داکر verify شده end-to-end | `AGENTS.md` → «Prisma 7 conventions»، [`history/migration/ATLAS_PLATFORM_RESTRUCTURE.md`](./history/migration/ATLAS_PLATFORM_RESTRUCTURE.md) |
| حذف تکرار کامپوننت‌های UI مترونیک (۶ فاز، هر ۵ اپ) | ~۲۰۰+ فایل فورک‌شده حذف و به `@atlas/ui` ریدایرکت شد؛ `SettingsProvider`/`Container` مرکزی و generic شد | [`history/migration/UI_CONSOLIDATION_PLAN.md`](./history/migration/UI_CONSOLIDATION_PLAN.md) |
| کاهش حجم ایمیج‌های production (فازهای ۱–۳ restructure) | از ~۴.۵GB به ~۹۰۰MB/۲۰۰MB به‌ازای هر اپ (بعد از هزینه‌ی اضافه‌ی Prisma 7) | [`history/migration/ATLAS_PLATFORM_RESTRUCTURE.md`](./history/migration/ATLAS_PLATFORM_RESTRUCTURE.md) |
| معماری Compose profiles (مدل دیپلوی per-app) | `docker-compose.prod.yml` با پروفایل مجزا برای هر اپ | [`history/migration/ATLAS_PLATFORM_RESTRUCTURE.md`](./history/migration/ATLAS_PLATFORM_RESTRUCTURE.md) §بخش صفر |
| راهنمای مشترک Prisma migrations | همه‌ی دستورات به‌روز شده برای `--config` (Prisma 7) | [`DATABASE_MIGRATIONS.md`](./DATABASE_MIGRATIONS.md) |

## 🔲 کار بعدی (اولویت‌بندی‌شده)

### اولویت ۱ — گپ‌های i18n باقی‌مانده از UI consolidation
- **`ai-print` اصلاً i18next واقعی نداره** — `providers/i18n-provider.tsx` فقط `DirectionProvider` خالیه، بدون `fa.json`/`en.json`. رشته‌های `@atlas/ui` در این اپ امن fallback به انگلیسی می‌کنن (بدون کرش) ولی فارسی نشون نمی‌دن. باید مثل ۴ اپ دیگه i18next واقعی راه‌اندازی بشه.
- **`aatilis-panel`'s `react-i18next`/`i18next` یک major عقب‌تره** (`^15.5.3`/`^25.2.1` در برابر `^17.0.7`/`^26.0.10` بقیه). چون `packages/core/ui` این‌ها رو peerDependency اعلام کرده، instance فیزیکی جدا resolve می‌شه و `useTranslation()` داخل کامپوننت‌های `@atlas/ui` Context مربوط به `I18nextProvider` این اپ رو نمی‌بینه — فارسی نشون نمی‌ده (fallback امن به انگلیسی). نیاز به آپدیت dependencyهای i18next این اپ.

جزئیات کامل در بخش «گپ‌های شناخته‌شده (هنوز حل نشده)» در انتهای [`history/migration/UI_CONSOLIDATION_PLAN.md`](./history/migration/UI_CONSOLIDATION_PLAN.md).

### اولویت ۲ — پاکسازی جزئی
- **`packages/core/database/prisma/schema.prisma`** (schema پایه، غیر per-app) و اسکریپت `db:generate` مربوطه به‌نظر از قبل از تفکیک per-app باقی‌مانده و بلااستفاده‌اند؛ چون هنوز `url = env(...)` دارند، تحت Prisma 7 اگر اجرا بشن خطا می‌دن. نیاز به بررسی و حذف یا migrate.
- **`aatilis-panel`'s `app/components/layouts` در برابر `layouts/`** و **`app/components/partials` در برابر `partials/`**: دو مسیر near-duplicate با liveness مخلوط (تأیید شده در [`history/migration/UI_CONSOLIDATION_PLAN.md`](./history/migration/UI_CONSOLIDATION_PLAN.md)، بخش پایانی) — نیاز به بررسی فایل‌به‌فایل جدا.

### اولویت ۳ — مسدود، منتظر بیرون از کنترل ما
- **ارتقای TypeScript به v7 (native/Go compiler)** — متوقف. `next build`/`eslint` هنوز به Compiler API کلاسیک وابسته‌اند. جزئیات کامل و شرط شروع دوباره در [`history/migration/TYPESCRIPT_7_UPGRADE.md`](./history/migration/TYPESCRIPT_7_UPGRADE.md).
- **هشدار کنسول `next-themes` با React 19.2** — `"Encountered a script tag while rendering React component"` از داخل `ThemeProvider` (`packages/core/ui/providers/theme-provider.tsx`). کد ما با مرجع Metronic (`vendor/metronic/.../providers/theme-provider.tsx`) دقیقاً یکسانه — علت، خودِ next-themes است که برای جلوگیری از چشمک‌زدن تم یک `<script>` داخلی رندر می‌کنه و React 19.2 برای این الگو هشدار سخت‌گیرانه‌ی جدیدی اضافه کرده. آخرین نسخه‌ی next-themes (0.4.6) هنوز این مورد را رفع نکرده (نسخه‌ی 1.0.0-beta از 2022 متروک است). Metronic خودش با `react@19.1.1` پین شده (نه 19.2.4 مثل ما) و به همین دلیل این هشدار رو نمی‌بینه. فقط یک هشدار dev-only بدون تأثیر عملکردی است — تصمیم فعلی: نادیده گرفتن. اگر بعداً next-themes آپدیت شد یا خواستیم React رو به‌طور عمدی downgrade/pin کنیم، این‌جا برگردیم.

## 📚 مستندات تاریخی (فقط مرجع، اقدام لازم نیست)

- [`history/`](./history/README.md) — کل تاریخچهٔ migration اولیه، پایپ‌لاین Turborepo، و یادداشت‌های موردی قالب. راهنمای پوشه در [`history/README.md`](./history/README.md).

---

**آخرین به‌روزرسانی:** ۱۴۰۵/۰۶/۱۲
