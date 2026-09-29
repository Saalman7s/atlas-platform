# B1 — ابزار `@atlas/metronic-sync` و تبدیل `@atlas/ui` به فایل تولیدی

| | |
|---|---|
| **مدل** | Sonnet 5 · high |
| **پیش‌نیاز** | A8 ✅ · B0 ✅ |
| **خروجی** | ابزار طبق [`METRONIC_SYNC.md`](../../core/architecture/METRONIC_SYNC.md) · همهٔ فایل‌های vendor-backed در `packages/core/ui/components/ui` تولیدی با سربرگ · اختلاف محتوایی = صفر |
| **مالکیت** | `packages/core/metronic-sync/**` · `packages/core/ui/components/ui/*` (فقط سربرگ‌ها از خروجی ابزار) · `package.json` ریشه (اسکریپت‌های `metronic:*`) · `docs/core/AGENT_TEMPLATE.md` (قانون ۹) · ردیف B1 |

---

## ۰ — اول از کاربر بپرس (AskUserQuestion)

1. **دامنه:** فقط `packages/core/ui/components/ui` در این فاز (پیشنهاد)؛ `components/common` و `hooks` هستهٔ UI بعداً؟ css‌های فورک‌شدهٔ Metronic در `apps/*/styles/metronic/` خارج از دامنه — تأیید؟
2. **دلیل patchهای قدیمی:** برای ۱۶ drift موجود که دلیلشان ثبت نشده، `# Reason:` از `git log` همان فایل استخراج شود (هش + عنوان کامیت) — کافی است؟
3. `metronic:check` همین الان به CI اضافه شود یا بعد از B2؟

---

## ۱ — بخوان

`docs/core/architecture/METRONIC_SYNC.md` (کامل — spec همین فاز است) · `docs/shaback/audit/A2-ui-deltas.md`

---

## ۲ — کارت

**۱. پکیج:** `packages/core/metronic-sync` — TS، `bin: { "metronic-sync": "./dist/cli.js" }`، build با `tsc` (سرویس Node اجرا می‌کند؛ تلهٔ ۳). وابستگی‌ها: `ts-morph` · `prettier` (API، کانفیگ مخزن) · `diff` (jsdiff). تست با `vitest`.

**۲. تست‌های واحد (قبل از اجرای روی مخزن):**
- import نگاشت‌نشده با `@/` → خطا با نام فایل و import
- patchها به ترتیب عددی؛ patch بدون `# Reason:` → خطا
- ادیت دستی فایل تولیدی → `check` قرمز
- `patch` روی فایل ادیت‌شده → patch جدید؛ `sync` بعدی همان خروجی ادیت‌شده را می‌سازد
- پوشه به‌عنوان `from` → ساختار حفظ

**۳. manifest:** یک entry به‌ازای هر فایل `packages/core/ui/components/ui/*.tsx` که در `vendor/metronic/metronic-tailwind-react-demos/components/ui/` هم‌نام دارد (`codemod: ui-component`). فایل‌های فقط-core (`jalali-date-picker`، `keenicons*`) entry **نمی‌گیرند**.

**۴. baseline patchها:** برای هر entry: خط لوله مراحل ۱–۳ در پوشهٔ موقت → `diff` با فایل کامیت‌شدهٔ فعلی (بدون سطر `// Source:`). اگر ناتهی → `NNNN-baseline.patch` با `# Reason:` از `A2-ui-deltas.md` یا طبق سؤال ۲.

**۵. اجرا:** `pnpm metronic:sync` روی همه → سربرگ‌ها.

**۶. سند:** قانون ۹ در `docs/core/AGENT_TEMPLATE.md` (`// Source:`) → «فایل‌های `@atlas/ui` تولیدی‌اند؛ `METRONIC_SYNC.md` §۷». وضعیت سربرگ `METRONIC_SYNC.md` را از «ابزار در B1 ساخته می‌شود» به «فعال» تغییر بده.

---

## ۳ — شرط قبولی

```bash
pnpm --filter @atlas/metronic-sync test
pnpm metronic:check                                                    # سبز
git diff -U0 packages/core/ui/components/ui \
  | grep -E '^[+-]' | grep -vE '^(\+\+\+|---)|^\+// (@generated|DO NOT EDIT)|^-// Source:' | wc -l   # 0 — هیچ تغییر محتوایی
pnpm typecheck                                                          # کل مخزن
```
- [ ] یک فایل (مثلاً `badge.tsx`) را دستی عوض کن → `metronic:check` قرمز → `metronic:patch ui/badge test --reason "test"` → `check` سبز → patch و تغییر را revert کن. خروجی‌ها در گزارش.
- [ ] `pnpm --filter @atlas/shaback e2e:smoke` سبز

## ۴ — کامیت

```
feat(ui): B1 — metronic-sync tool; @atlas/ui components are now generated from vendor
```
