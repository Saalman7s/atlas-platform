# B2 — `@atlas/app-shell`: پوستهٔ کامل Metronic برای همهٔ اپ‌ها

| | |
|---|---|
| **مدل** | **نشست ۱ — Opus 5 · high:** spec قرارداد در `docs/core/features/app-shell.md` · **نشست ۲ — Sonnet 5 · high:** اجرا |
| **پیش‌نیاز** | B1 ✅ |
| **خروجی** | `packages/features/app-shell` با `layouts/demo1` (پوستهٔ شبک) و `layouts/layout-14` (در gallery) · شبک روی آن · `app/components/layouts/main` شبک حذف |
| **مالکیت نشست ۲** | `packages/features/app-shell/**` · `packages/core/metronic-sync/{manifest.json,codemods/shell-layout.ts,patches/layout__*,patches/partials__*}` · `packages/core/ui/index.ts` (export `lib/utils`، `lib/helpers`) · `apps/shaback/app/(protected)/layout.tsx` · `apps/shaback/app/components/{layouts,partials}/**` · `apps/shaback/config/**` · `apps/shaback/{package.json,next.config.ts,tsconfig.json}` · ردیف B2 |

---

## هدف کاربر (عیناً)

پوستهٔ پایه طوری که **هر demo یا layout از Metronic** را بشود راحت پیاده کرد؛ همهٔ اصلاحات و امکانات Metronic را
داشته باشد؛ و **ارتقای Metronic نشکند** و کار زیادی نبرد. پوستهٔ شبک پخته‌ترین است و مبنا.

---

## نشست ۱ (Opus) — spec

### ۰ — بپرس (AskUserQuestion)

1. **layout پیش‌فرض پلتفرم:** `demo1` (مبنای پوستهٔ شبک؛ diff امروز: `header` ۱۴۸ خط، `sidebar-menu` ۲۰۷، `mega-menu` ۱۰۹ + `bottom-nav` و `subscription-status-widget` جدید) — تأیید؟
2. **layout دوم برای اثبات «هر layout»:** `layout-14` (بازار، از starter-kit) — یا دیگری؟
3. **capabilityهای پوسته** — همه یا کدام: منوی پایین موبایل · sheet کشویی موبایل · loading ناوبری · اسلات سوییچر tenant · اسلات اعلان · اسلات پشتیبانی · اسلات جست‌وجو · آگاهی از مینی‌اپ (مخفی کردن هدر/back بومی) · ویجت وضعیت اشتراک · تنظیمات چیدمان (جمع‌شدن سایدبار، تم)
4. پذیرش در اپ‌های دیگر در همین فاز؟ پیشنهاد: **نه** — ردیف‌های C.

### spec باید این‌ها را قفل کند

| بخش | محتوا |
|---|---|
| **contract** | تایپ‌های `ShellConfig` (`menu: MenuConfig` · `brand` · `bottomNav` · `capabilities`)، `ShellProvider`، `useShell()`، `useMenu()` — جایگزین دقیق هر import `@/config/*` · `@/hooks/use-menu` · `@/providers/settings-provider` در فایل‌های Metronic (فهرست importهای واقعی `demo1` و `layout-14` را از vendor دربیاور) |
| **slots** | نام، محل رندر در هر layout، props |
| **مرز patch و slot** | patch روی فایل تولیدی **فقط** برای: افزودن نقطهٔ slot، اتصال contract، رفع باگ. هر محتوای مختص اپ → slot. هر ردیف diff امروز پوستهٔ شبک در یکی از این سه دسته یا «به اپ منتقل می‌شود» |
| **فایل‌های غیرتولیدی** | نوآوری‌های شبک که در vendor نیستند (`bottom-nav`، `adaptive-sheet`، `navigation-loading`) → `src/mobile/*` با مالکیت پکیج |
| **manifest** | entryهای `layout/demo1`، `layout/layout-14`، و هر `partials/*` که importشان لازم دارد؛ جدول کامل `codemods/shell-layout.ts` |
| **نگاشت فایل** | هر فایل `apps/shaback/app/components/layouts/main/**` و partial مصرفی → مقصد (تولیدی+patch · `src/mobile` · slot در اپ · حذف) |
| **gallery** | صفحهٔ dev در `apps/shaback/app/(dev)/shell-gallery` با منوی ساختگی، سوییچ بین دو layout؛ در production `notFound()` |
| **رویهٔ افزودن layout سوم** | ۵ گام — این همان «راحتی» خواستهٔ کاربر است و باید در spec به‌صورت دستورالعمل بیاید |

خروجی نشست ۱: فقط `docs/core/features/app-shell.md` + به‌روزرسانی ردیف B2. کامیت `docs(app-shell): B2 spec`.

---

## نشست ۲ (Sonnet) — اجرا

### ۰ — بپرس

فقط اگر spec ردیف 🔴 باز دارد.

### کارت

کارت‌ها = بخش «نگاشت فایل» و «manifest» spec به ترتیب. بعد از هر گروه: `pnpm metronic:check` و `pnpm --filter @atlas/shaback typecheck`.

### شرط قبولی

```bash
pnpm metronic:check && pnpm check:layers && pnpm typecheck
ls apps/shaback/app/components/layouts 2>/dev/null | wc -l          # 0
pnpm --filter @atlas/shaback e2e:smoke && pnpm --filter @atlas/shaback e2e:critical
```
- [ ] مقایسهٔ کنار‌به‌کنار پروداکشن فعلی (قبل از B2) و dev (بعد از B2) در ۱۲۸۰ و ۳۷۵: سایدبار، هدر، mega menu، منوی پایین، sheetها، مینی‌اپ ایتا (nightly)
- [ ] gallery: `demo1` و `layout-14` هر دو با منوی ساختگی رندر، بدون خطای کنسول
- [ ] **آزمون «layout سوم»:** طبق رویهٔ spec یک layout دیگر (مثلاً `layout-1`) در کمتر از ۵ گام به gallery اضافه و سپس revert شود — تعداد فرمان‌ها و patchهای لازم در گزارش

### کامیت

```
feat(app-shell): B2 — metronic app shell package; shaback runs on it
```
