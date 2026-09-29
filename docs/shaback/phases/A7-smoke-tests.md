# A7 — هارنس Playwright و `data-testid`

| | |
|---|---|
| **مدل** | Sonnet 5 · high |
| **پیش‌نیاز** | A3–A6 ✅ |
| **خروجی** | `pnpm --filter @atlas/shaback e2e:smoke` روی ۱۰۵ مسیر + `e2e:critical` روی جریان‌های کلیدی — تور ایمنی فازهای B |
| **مالکیت** | `apps/shaback/e2e/**` · `apps/shaback/package.json` (devDependency و اسکریپت) · **فقط افزودن ویژگی `data-testid`** در `apps/shaback/app/**` و `components/**` · ردیف A7 |

> اولین هارنس Playwright کامیت‌شدهٔ مخزن است (بازار هارنسش را کامیت نکرد — `docs/bazaar/NOTES.md`).

---

## ۰ — اول از کاربر بپرس (AskUserQuestion)

1. **کاربران e2e:** یک کاربر عادی و یک مدیر **با رمز** (ورود با `login-password` — OTP در تست پایدار نیست) در backend dev بسازم؟ شماره/رمز در `apps/shaback/e2e/.env.e2e` (gitignore) بماند؟
2. **دادهٔ ثابت:** workspace و کانال آزمایشی برای مسیرهای پویا (`[channelId]`، `[workspaceId]`، …) — بسازم یا شناسه‌های موجود؟
3. اجرای CI روی runner Gitea الان اضافه شود یا فقط محلی؟ پیشنهاد: فقط محلی تا بعد از A8.

---

## ۱ — بخوان

`docs/shaback/COVERAGE.md` · `docs/shaback/audit/A*-source-bugs.md` (رفتارهایی که تست نباید «درست» فرض کند) · `docs/core/playbook/NEW_APP.md` §۷

---

## ۲ — کارت

**۱. نصب:** `@playwright/test` در devDependencies اپ. مرورگر: اگر `~/.cache/ms-playwright/chromium-<build>` با نسخهٔ نصب‌شده جور است، دانلود نکن (`npx playwright --version` را با پوشه‌های کش مقایسه کن)؛ وگرنه `pnpm exec playwright install chromium`.

**۲. ساختار:**
```
apps/shaback/e2e/
├── playwright.config.ts   baseURL = process.env.SHABACK_E2E_BASE_URL ?? 'http://localhost:3015' · locale fa-IR · projects: desktop (1280) · mobile (375)
├── fixtures.ts            ورود یک‌باره با UI رمز → storageState برای user و admin · جمع‌کنندهٔ console/pageerror/پاسخ ≥500
├── routes.ts              آرایهٔ ۱۰۵ مسیر از COVERAGE: { path, role, params?, readonly: true }
├── smoke.spec.ts          @smoke — داده‌محور روی routes.ts
└── critical/*.spec.ts     @critical — جریان‌های کلیدی
```
اسکریپت‌ها: `"e2e": "playwright test -c e2e"` · `"e2e:smoke": "playwright test -c e2e --grep @smoke"` · `"e2e:critical": "playwright test -c e2e --grep @critical"`

**۳. smoke — برای هر مسیر:** پاسخ ناوبری < 400 · `[data-testid="page-root"]` visible · صفر `pageerror` · صفر پاسخ ≥ 500 · خطای کنسول فقط در allowlist (`Encountered a script tag` از next-themes). مسیر پویا: شناسه از سؤال ۲. مسیرهای ⛔ در COVERAGE → `test.skip` با همان دلیل.
**smoke هیچ عمل مخربی نمی‌کند** — روی پروداکشن هم اجرا می‌شود (A8).

**۴. `data-testid`** — قرارداد `<area>-<element>` kebab-case:
- هر صفحه: ریشهٔ محتوای صفحه `page-root`
- پوسته: `shell-sidebar` · `shell-bottom-nav` · `shell-notifications-trigger` · `shell-support-trigger` · `shell-search-trigger` · `shell-user-menu` · `shell-workspace-switcher` · `shell-subscription-lock`
- جریان‌ها: `signin-phone` · `signin-password` · `signin-submit` · `post-form-content` · `post-form-channel-<id>` · `post-submit-draft` · `post-submit-schedule` · `calendar-event-<id>` · `calendar-day-<yyyy-mm-dd>` · `workspace-create-submit`

فقط ویژگی اضافه کن؛ هیچ تغییر ساختار/کلاس.

**۵. critical:** ورود رمز (user و admin) · پیش‌نویس بساز → در `/posts/drafts` ببین → حذف · تقویم: پیش‌نویس آزمایشی را به فردا بکش → رفرش → همان‌جا · سوییچ workspace → ماندگاری بعد از رفرش · تغییر زبان en → `dir=ltr` → برگشت · (اگر دادهٔ A3 سؤال ۳ هست) workspace منقضی → `shell-subscription-lock`.
هر spec دادهٔ خودش را می‌سازد و در `afterEach` پاک می‌کند.

---

## ۳ — شرط قبولی

```bash
docker compose -f docker-compose.dev.yml up -d shaback
pnpm --filter @atlas/shaback e2e:smoke      # سبز؛ skipها = دقیقاً ردیف‌های ⛔ COVERAGE
pnpm --filter @atlas/shaback e2e:critical   # سبز
pnpm --filter @atlas/shaback e2e:smoke      # اجرای دوم هم سبز — flaky نیست
```
گزارش: زمان اجرا، تعداد pass/skip، فهرست skipها با دلیل.

## ۴ — کامیت

```
test(shaback): A7 — playwright smoke and critical flows
```
