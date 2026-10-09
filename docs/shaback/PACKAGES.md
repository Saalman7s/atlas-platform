# کاتالوگ پکیج‌های استخراجی از شبک

> **قرارداد هر پکیج:** [`FEATURE_PACKAGES.md`](../core/architecture/FEATURE_PACKAGES.md). **رویهٔ هر فاز:** [`phases/B-package.md`](./phases/B-package.md).
> **spec هر پکیج در شروع همان فاز نوشته می‌شود** (`docs/core/features/<name>.md`)، نه الان — spec زودنوشته
> موقع پیاده‌سازی بازطراحی می‌شود (درس فاز ۱۲ بازار). این جدول فقط دامنه و ترتیب را قفل می‌کند.
>
> ستون «دوم»: مصرف‌کنندهٔ دوم **نامزد** — در سؤال ابتدای فاز تأیید یا رد می‌شود (FEATURE_PACKAGES §۴).
> پذیرش در مصرف‌کنندهٔ دوم در فاز B انجام **نمی‌شود**؛ ردیف‌های C در `ROADMAP.md`.

---

## ۱. زیرساخت (ترتیب ثابت)

| فاز | پکیج / کار | لایه | خروجی | سند |
|---|---|---|---|---|
| B0 | لایه‌ها + `dependency-cruiser` + `@atlas/api-shaback` | — / api | `packages/features/`، `packages/api/`، `pnpm check:layers`، کلاینت تولیدی | [`B0`](./phases/B0-foundations.md) |
| B1 | `@atlas/metronic-sync` + تبدیل `@atlas/ui` به فایل تولیدی | core | ۵۷+۲۲ entry، patchهای اصلاحات فعلی | [`B1`](./phases/B1-metronic-sync.md) |
| B2 | `@atlas/app-shell` | features | `layouts/demo1` (پوستهٔ شبک) + `layouts/layout-14` در gallery + contract | [`B2`](./phases/B2-app-shell.md) |

## ۲. ماژول‌ها (ترتیب پیشنهادی — در سؤال هر فاز قابل تغییر)

| فاز | پکیج | مبدأ در `apps/shaback` | متغیر بین اپ‌ها (adapter · slot · capability) | دوم | وابسته به |
|---|---|---|---|---|---|
| B3 | `@atlas/mini-app` | `providers/eitaa-provider.tsx` · `hooks/useEitaa*` · `store/navigationStore.ts` · `lib/eitaa/utils.ts` · بخش ایتای `(protected)/layout.tsx` | میزبان: `eitaa` · `bale` (SDK سبک Telegram)؛ adapter ورود با initData | ندارد (امروز هیچ اپ دیگری در ایتا/بله اجرا نمی‌شود) → experimental | app-shell |
| B4 | `@atlas/tenant` | `store/workspaceStore.ts` · `hooks/use-workspace-capabilities.ts` · `components/workspace/workspace-access-guard.tsx` · `partials/subscription-locked-overlay` · `workspace/{all,create,edit,members,teams}` | نوع tenant و قابلیت‌ها، adapter فهرست/سوییچ/اعضا، قفل اشتراک | `bazaar` (`org-switcher.tsx`) | app-shell |
| B5 | `@atlas/notifications` | `hooks/use-notifications.ts` · `use-notification-preferences.ts` · `topbar/notifications-sheet.tsx` · `dropdown-menu-notifications.tsx` · `account/notifications` | نوع اعلان → آیکون/لینک (slot)، کانال‌های ترجیح | `etebar` (ماژول notifications) | app-shell |
| B6 | `@atlas/support` | `topbar/sheet-chat.tsx` · `tabs/*` · `providers/{support-chat,chatwoot,goftino}-provider.tsx` | adapter تیکت؛ ارائه‌دهندهٔ چت زنده: `chatwoot` · `goftino` · `none` | `aatilis-panel` | app-shell |
| B7 | `@atlas/global-search` | `partials/dialogs/search/*` · `hooks/use-global-search.ts` | adapter جست‌وجو با گروه نتیجه | `etebar` | app-shell |
| B8 | `@atlas/error-reporting` | `components/ErrorBoundary.tsx` · `GlobalErrorInitializer.tsx` · `lib/global-error-handler.ts` | adapter ارسال (endpoint backend / console) | همهٔ اپ‌ها | — |
| B9 | `@atlas/pwa` | **جدید** (MOBILE.md §۱۱) | manifest به‌ازای اپ/tenant، آیکون، راهنمای نصب iOS | همهٔ اپ‌ها | — |
| B10 | `@atlas/uploader` | `hooks/use-file-upload.ts` · `use-upload-limits.ts` · `posts/components/use-post-media-upload.ts` (XHR با پیشرفت) · `components/image-input/*` · `signup/components/avatar-*` + ادغام با `@atlas/ui` `use-s3-file-upload`/`file-upload` | adapter امضای آپلود/محدودیت، انواع رسانه | `mizban` (عکس) · `etebar` (فاکتور) | — |
| B11 | `@atlas/calendar` | `components/ui/calendar/*` · `app/(protected)/calendar/*` · `lib/jalali-calendar-utils.ts` · `lib/iranian-occasions-data.ts` → `contracts/occasions.json` | adapter رویداد/جابه‌جایی/مناسبت، رنگ وضعیت، نماها | `mizban` (رویداد) · `vakil-yar`؟ | — |
| B12 | `@atlas/phone-auth` | `(auth)/*` · `store/authStore.ts` · `forms/*` · `hooks/use-recaptcha-v2.ts` | adapter (FastAPI JWT یا NextAuth credentials)، کانال OTP (`sms` · `bale`)، slot دکمه‌های OAuth | `etebar`/`aatilis` (مدل `oTP` در `AuthDb`) | uploader |
| B13 | `@atlas/onboarding` | `welcome/components/*` | تعریف گام‌ها (slot) | `onboarding-uzify` | — |
| B14 | `@atlas/connect-wizard` | `channels/components/{connect-shell,connect-fields-step,connect-success-state,connect-sidebar,connect-placeholder-page,use-channel-connect}` | تعریف گام/فیلد، adapter اتصال | ضعیف: `aatilis-panel`؟ → احتمالاً experimental | — |
| B15 | `@atlas/composer` | `posts/components/*` · `components/common/rich-text-editor.tsx` · `platformCapabilities` → `contracts/` | «مقصد» عمومی به‌جای کانال؛ ماتریس قابلیت مقصد؛ adapter پیش‌نویس/انتشار | ندارد → experimental | uploader · calendar(اختیاری) |
| B16 | `@atlas/billing` | `workspace/billing/*` · `workspace/wallet/*` · `admin/{plans,subscriptions,payments}` | adapter پلن/پرداخت/کیف پول، درگاه‌ها | `aatilis-panel` (۴ پلن، Zibal) | tenant |
| B17 | `@atlas/account-security` | `account/security/*` | adapter نشست/دستگاه/لاگ | همهٔ اپ‌ها | — |
| B18 | `@atlas/rbac-admin` | `admin/roles/*` · `admin/permissions/*` · `store/accessStore.ts` | adapter نقش/مجوز، گروه‌بندی مجوزها | `bazaar` (users-and-permissions) | — |
| B19 | `@atlas/referral` | `account/referral/*` · `other/refer` | adapter کد/فهرست/پاداش | نامزد ندارد → experimental | — |

## ۳. عمداً در اپ می‌ماند

لندینگ · داشبورد · صفحهٔ کانال و گروه کانال · مدیریت workspaceها در admin · راهنمای پلتفرم‌ها ·
placeholderها (`saved-replies`، `tags`، `other/*`) · نگاشت enum پلتفرم‌های شبک.

---

**آخرین به‌روزرسانی:** ۱۴۰۵/۰۶/۲۲
