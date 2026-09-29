# B3…B19 — رویهٔ استخراج هر پکیج ماژول

> ترتیب و دامنه: [`../PACKAGES.md`](../PACKAGES.md) §۲ · قرارداد: [`FEATURE_PACKAGES.md`](../../core/architecture/FEATURE_PACKAGES.md).
> هر پکیج **دو نشست** است. قبل از شروع، ردیف `B<n>` را به `ROADMAP.md` اضافه کن.

---

## نشست ۱ — spec (Opus 5 · high)

### ۰ — بپرس (AskUserQuestion)

1. **مصرف‌کنندهٔ دوم:** نامزد ستون «دوم» `PACKAGES.md` — تأیید · رد (→ `experimental`) · اپ دیگر؟ برای نامزد تأییدشده، در کد آن اپ نشان بده دقیقاً کدام صفحه مصرف می‌کند.
2. **capabilityها:** فهرست رفتارهای قابل خاموش/روشن که از کد شبک استخراج کردی — کدام در نسخهٔ اول؟
3. هر رفتار مبدأ که **منبع-باگ** ثبت‌شده دارد (`audit/A*-source-bugs.md`): در پکیج رفع شود یا عیناً حفظ؟
4. (اگر نامزد دوم وجود دارد) آیا نیاز آن اپ چیزی می‌خواهد که شبک ندارد؟ در نسخهٔ اول باشد؟

### spec — `docs/core/features/<name>.md`، دقیقاً این بخش‌ها

| بخش | محتوا |
|---|---|
| دامنه | ردیف‌های `COVERAGE.md` که پوشش می‌دهد؛ آنچه عمداً بیرون می‌ماند |
| `src/core` | تایپ‌ها و zod به‌صورت کد کامل؛ قواعد کسب‌وکار به‌صورت **جدول** (ورودی → خروجی) — مبنای بازنویسی Kotlin |
| adapter | interface کامل TS با کامنت هر متد: معنا، خطاها |
| slots · labels · capabilities | جدول: نام · نوع · پیش‌فرض · کجا رندر |
| `contracts/*.json` | شکل JSON + مبدأ داده |
| نگاشت فایل | هر فایل مبدأ در `apps/shaback` → مقصد در پکیج · adapter اپ · حذف |
| adapter شبک | کد `apps/shaback/lib/adapters/<name>.ts` روی `@atlas/api-shaback` (نام دقیق توابع SDK تولیدی — `grep` کن) |
| gallery | adapter ساختگی و حالت‌هایی که نشان می‌دهد |
| قبولی | FEATURE_PACKAGES §۶ + specهای e2e مرتبط + هر تست واحد `src/core` |
| 🔴 تصمیم‌های باز | اگر هست |

کامیت: `docs(<name>): B<n> spec`.

---

## نشست ۲ — اجرا (Sonnet 5 · high)

**مالکیت:** `packages/features/<name>/**` · `apps/shaback/lib/adapters/<name>.ts` · فایل‌های مبدأ در ستون «نگاشت فایل» spec · `apps/shaback/{package.json,next.config.ts,tsconfig.json}` (فقط افزودن پکیج) · `apps/shaback/providers/i18n-provider.tsx` (فقط `addResourceBundle`) · ردیف B<n>

**۰ — بپرس:** فقط ردیف‌های 🔴 spec.

**کارت:** ۱) اسکلت طبق FEATURE_PACKAGES §۲ ۲) `src/core` + تست واحد ۳) adapter + provider + hooks ۴) انتقال کامپوننت‌ها طبق نگاشت (کپی از `apps/shaback`، import به `@atlas/ui` و `./core`) ۵) adapter شبک ۶) جایگزینی در صفحات شبک ۷) حذف کپی‌های محلی ۸) gallery ۹) `README.md` پکیج

**شرط قبولی:**
```bash
pnpm check:layers && pnpm metronic:check && pnpm typecheck
pnpm --filter @atlas/<name> test
git grep -n "<نام کامپوننت‌های اصلی>" apps/shaback | grep -v "@atlas/<name>"   # خالی
pnpm --filter @atlas/shaback e2e:smoke && pnpm --filter @atlas/shaback e2e:critical
```
- [ ] مسیرهای COVERAGE مرتبط: کنار‌به‌کنار با پروداکشن — رفتار یکسان
- [ ] gallery بدون شبک (adapter ساختگی) همهٔ capabilityها را نشان می‌دهد

**کامیت:** `feat(<name>): B<n> — extract @atlas/<name> from shaback`
**پایان:** ردیف C (`@atlas/<name> → <اپ دوم>`) به `ROADMAP.md` اضافه شود اگر نامزد تأیید شد.
