# همگام‌سازی Metronic — vendor-sync · codemod · صف patch

> **وضعیت:** تصمیم تثبیت‌شده (۱۴۰۵/۰۶/۲۲). ابزار در فاز `B1` شبک ساخته می‌شود —
> [`../../shaback/phases/B1-metronic-sync.md`](../../shaback/phases/B1-metronic-sync.md).
> تا آن زمان قانون فعلی (کپی + `// Source:`) در [`../AGENT_TEMPLATE.md`](../AGENT_TEMPLATE.md) معتبر است.

---

## ۱. مسئله

هر فایل Metronic که کپی و دستی ادیت شود، در ارتقای بعدی Metronic باید دستی diff شود. نتیجه
drift تدریجی است — همان چیزی که UI consolidation مجبور شد ۲۰۰+ فایلش را پاک کند.

**اندازه‌گیری امروز** (`vendor/.../react-demos/components/ui` در برابر `packages/core/ui/components/ui`):

| دسته | تعداد | یعنی |
|---|---|---|
| مشترک بین vendor و core | ۵۷ | — |
| یکسان، به‌جز import و فرمت | **۴۱** | codemod + prettier خالص کافی است |
| تفاوت محتوایی | **۱۶** | اصلاحات عمدی ما — مثلاً `dialog`/`sheet`: `max-h-[85vh]` + `overflow-y-auto`؛ `stepper`: خواندن ref حین render برای React 19 به effect منتقل شده |
| فقط در core | ۳ | `jalali-date-picker`، `keenicons*` — مالکیت core، خارج از sync |

یعنی مکانیزم عملی است: ۴۱ فایل بدون patch، ۱۶ فایل هرکدام یک patch کوچک.

---

## ۲. خط لوله

```
vendor/metronic/<repo>/<path>        ← هرگز ادیت نمی‌شود
   │ ۱. copy
   │ ۲. codemod (ts-morph): بازنویسی import طبق قاعدهٔ entry — import نگاشت‌نشده = خطا
   │ ۳. prettier با کانفیگ مخزن
   │ ۴. اعمال patchها به ترتیب شماره (jsdiff، fuzz = 0)
   │ ۵. سربرگ generated
   ▼
<to>                                 ← کامیت می‌شود؛ دستی ادیت نمی‌شود
```

سربرگ هر فایل تولیدی (جایگزین `// Source:` فعلی):

```ts
// @generated metronic-sync · ui/dialog · from metronic-tailwind-react-demos/components/ui/dialog.tsx@9.3.4 · patches: 1
// DO NOT EDIT — edit, then run: pnpm metronic:patch ui/dialog <slug> --reason "…"
```

---

## ۳. فایل‌ها

```
packages/core/metronic-sync/
├── package.json              name: @atlas/metronic-sync · bin: metronic-sync
├── manifest.json             همهٔ entryها
├── codemods/
│   ├── ui-component.ts       برای packages/core/ui
│   └── shell-layout.ts       برای packages/features/app-shell
├── patches/<entry-id>/NNNN-<slug>.patch   (entry-id با «/» → «__»)
└── src/                      cli · pipeline · report
```

### `manifest.json`

```json
{
  "vendorVersion": "9.3.4",
  "vendorRoot": "vendor/metronic",
  "entries": [
    { "id": "ui/dialog", "from": "metronic-tailwind-react-demos/components/ui/dialog.tsx",
      "to": "packages/core/ui/components/ui/dialog.tsx", "codemod": "ui-component" },
    { "id": "layout/demo1", "from": "metronic-tailwind-react-demos/app/components/layouts/demo1",
      "to": "packages/features/app-shell/src/layouts/demo1", "codemod": "shell-layout" }
  ]
}
```

`from` می‌تواند فایل یا پوشه باشد (پوشه = همهٔ فایل‌ها با ساختار حفظ‌شده).

### هر patch

```diff
# Reason: dialog body must scroll inside 85vh on mobile — long forms overflowed the viewport
# Author-phase: shaback A2
--- a/packages/core/ui/components/ui/dialog.tsx
+++ b/packages/core/ui/components/ui/dialog.tsx
@@ …
```

خط `# Reason:` الزامی است؛ ابزار patch بدون دلیل را رد می‌کند. دلیل همان چیزی است که در
ارتقای بعدی تصمیم «هنوز لازم است یا upstream حلش کرد؟» را ممکن می‌کند.

---

## ۴. فرمان‌ها

| فرمان | کار | کی |
|---|---|---|
| `pnpm metronic:sync [id…]` | اجرای خط لوله برای همه یا entryهای نام‌برده | بعد از افزودن entry/patch |
| `pnpm metronic:check` | تولید در پوشهٔ موقت + مقایسه با فایل‌های کامیت‌شده؛ اختلاف = exit 1 | CI و قبل از هر کامیت روی فایل تولیدی |
| `pnpm metronic:patch <id> <slug> --reason "…"` | diff وضعیت فعلی فایل (بدون سربرگ) با خروجی مرحلهٔ ۳+patchهای قبلی → patch بعدی | بعد از ادیت عمدی فایل تولیدی |
| `pnpm metronic:add <id> <from> <to> <codemod>` | افزودن entry + sync همان | آوردن کامپوننت/layout جدید |
| `pnpm metronic:upgrade` | بعد از جایگزینی vendor: گزارش هر patch (`clean` / `rejected`) + فایل‌های جدید upstream که در manifest نیستند | ارتقای Metronic |

---

## ۵. قاعدهٔ codemod

import نگاشت‌نشده با `@/` **خطای سخت** است و فهرست کامل را چاپ می‌کند — هیچ fallback بی‌صدا.

| codemod | `@/components/ui/X` | `@/lib/utils` · `@/lib/helpers` | `@/hooks/X` | `@/config/*` · `@/providers/settings-provider` · `@/hooks/use-menu` | `@/partials/*` |
|---|---|---|---|---|---|
| `ui-component` | `./X` | `../../lib/utils` · `../../lib/helpers` | `../../hooks/X` | ❌ خطا | ❌ خطا |
| `shell-layout` | `@atlas/ui` | `@atlas/ui` | `@atlas/ui` یا `../../hooks/X` | `../../contract` (قرارداد پوسته) | `../../partials/*` (entry جدا) |

جدول کامل نگاشت در `codemods/*.ts` است؛ این جدول فقط شکل را نشان می‌دهد.
⚠️ امروز `packages/core/ui/index.ts` فایل‌های `lib/utils` و `lib/helpers` را export **نمی‌کند** — نگاشت `shell-layout` به `@atlas/ui` برای `cn`/`toAbsoluteUrl` تا افزودن آن export (کارت فاز B2) کار نمی‌کند. نگاشت `ui-component`
از خود `packages/core/ui` امروز استخراج شده (مثلاً `button.tsx`: تنها تفاوت
`@/lib/utils` → `../../lib/utils`).

---

## ۶. رویهٔ ارتقای Metronic (مثلاً 9.3.4 → 9.4.0)

1. کامیت خالص vendor: محتوای `vendor/metronic/` جایگزین؛ پیام `chore(vendor): metronic 9.4.0 raw` — **هیچ تغییر دیگری**
2. `vendorVersion` در `manifest.json` → `9.4.0`
3. `pnpm metronic:upgrade` → گزارش. برای هر `rejected`: فایل تولیدی را دستی درست کن، `metronic:patch` با همان slug و `--reason` به‌روز؛ اگر upstream خودش حل کرده، patch را حذف کن و در پیام کامیت بگو
4. برای فایل‌های جدید upstream که لازم‌اند: `metronic:add`
5. `pnpm metronic:check` · `pnpm typecheck` · تست Playwright اپ‌های مصرف‌کننده (`@smoke`)
6. یک کامیت `chore(ui): upgrade metronic to 9.4.0` با جدول patchهای حذف/بازنویسی‌شده در بدنه

---

## ۷. قاعده برای agent

- فایلی با سربرگ `@generated metronic-sync` را **مستقیم کامیت نکن**. ادیت → `metronic:patch` → `metronic:check` سبز → کامیت فایل + patch با هم.
- فایل Metronic جدید را **کپی نکن**؛ `metronic:add`.
- اگر `metronic:check` در CI قرمز شد و تو فایل تولیدی را لمس نکرده‌ای، یعنی نشست دیگری patch را بدون sync کامیت کرده — به کاربر گزارش بده، «درستش» نکن.

---

**آخرین به‌روزرسانی:** ۱۴۰۵/۰۶/۲۲
