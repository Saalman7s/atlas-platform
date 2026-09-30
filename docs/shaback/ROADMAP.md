# شبک — نقشهٔ راه مهاجرت

> 🔴 **منبع حقیقت وضعیت.** هر نشست فقط ردیف خودش را به‌روز می‌کند: وضعیت + هش کامیت + تاریخ.
> تصمیم‌ها در [`PLAN.md`](./PLAN.md)؛ «تمام‌شدن A» در [`COVERAGE.md`](./COVERAGE.md).
>
> وضعیت: 🔲 شروع‌نشده · 🟡 در جریان · ✅ تمام (با هش) · ⛔ مسدود (دلیل در ستون یادداشت)

---

## پیش‌نیاز (بیرون از اطلس — مخزن شبک)

| # | کار | مالک | وضعیت | یادداشت |
|---|---|---|---|---|
| P0 | دیپلوی master شبک به پروداکشن (`scripts/turbo-deploy.sh` مخزن شبک) و ثبت هش دیپلوی‌شده به‌عنوان **baseline** | کاربر / نشست مخزن شبک | ✅ | dcbf78c (۱۴۰۵/۰۷/۰۷) |

## فاز A — انتقال بی‌تغییر

| فاز | عنوان | مدل · effort | وابسته | موازی با | وضعیت | کامیت |
|---|---|---|---|---|---|---|
| [A0](./tasks/A0/PACK.md) | baseline، ممیزی کد مرده، طبقه‌بندی placeholder | ۷ کارت (+۷ب) — جدول pack | P0 | — | ✅ | `bbb56e38`…`8b48afb5` |
| [A1](./tasks/A1/PACK.md) | `apps/shaback`: کپی درخت، نسخه‌ها، alias، i18n، compose، health | ۸ کارت — جدول pack | A0 | — | ✅ | `45d0defe`…`96cd3f8b` (۸ از ۸) |
| [A2](./phases/A2-ui-dedup.md) | `components/ui` → `@atlas/ui` | Sonnet 5 · high | A1 | — | 🔲 | |
| [A3](./phases/A3-A6-parity-slices.md#a3) | parity: ورود، ایتا، لندینگ، welcome، dashboard | Sonnet 5 · high | A2 | A4 A5 A6 B0 | 🔲 | |
| [A4](./phases/A3-A6-parity-slices.md#a4) | parity: پست، تقویم، کانال، امکانات | Sonnet 5 · high | A2 | A3 A5 A6 B0 | 🔲 | |
| [A5](./phases/A3-A6-parity-slices.md#a5) | parity: workspace، billing، wallet، other | Sonnet 5 · high | A2 | A3 A4 A6 B0 | 🔲 | |
| [A6](./phases/A3-A6-parity-slices.md#a6) | parity: account، admin | Sonnet 5 · high | A2 | A3 A4 A5 B0 | 🔲 | |
| [A7](./phases/A7-smoke-tests.md) | هارنس Playwright + `data-testid` برای همهٔ مسیرها | Sonnet 5 · high | A3–A6 | — | 🔲 | |
| [A8](./phases/A8-cutover.md) | پروداکشن از اطلس + بازنشستگی `frontend/` قدیم | Sonnet 5 · high | A7 | — | 🔲 | |

## فاز B — رشد پلتفرم

| فاز | عنوان | spec · اجرا | وابسته | وضعیت | کامیت |
|---|---|---|---|---|---|
| [B0](./phases/B0-foundations.md) | لایه‌ها، `check:layers`، `@atlas/api-shaback` | Sonnet 5 · high | A2 | 🔲 | |
| [B1](./phases/B1-metronic-sync.md) | `@atlas/metronic-sync` + `@atlas/ui` تولیدی | Sonnet 5 · high | A8 · B0 | 🔲 | |
| [B2](./phases/B2-app-shell.md) | `@atlas/app-shell` | Opus 5 (contract) · Sonnet 5 | B1 | 🔲 | |
| B3…B19 | ماژول‌ها — [`PACKAGES.md`](./PACKAGES.md) §۲ به ترتیب؛ رویه: [`B-package.md`](./phases/B-package.md) | Opus 5 (spec) · Sonnet 5 | B2 | 🔲 | |

> برای هر پکیج B3+، هنگام شروع یک ردیف جدا همین‌جا اضافه کن: `| B<n> | @atlas/<name> | … |`.

## H — سخت‌سازی (بعد از A8، هرکدام با سؤال از کاربر)

| # | کار | وضعیت |
|---|---|---|
| H1 | session امن: توکن از localStorage به کوکی httpOnly با BFF در `apps/shaback` (نیاز به هماهنگی backend) | 🔲 |
| H2 | حذف کامل `axios` خام و `types/index.ts` به نفع `@atlas/api-shaback` | 🔲 |
| H3 | حذف زبان‌های stub (`ar/de/es/ch`) در صورت تأیید A1 | 🔲 |

## C — پذیرش در مصرف‌کنندهٔ دوم (هر ردیف جدا، با سؤال از کاربر)

| # | پکیج → اپ | وضعیت |
|---|---|---|
| — | با اتمام هر پکیج B اضافه شود | |

---

**آخرین به‌روزرسانی:** ۱۴۰۵/۰۷/۰۹
