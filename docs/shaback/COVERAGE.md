# ممیزی پوشش — معیار «هیچ‌چیز گم نشد»

> **این سند تعریف تمام‌شدن فاز A است.** هر ردیف یک سطح رابط مبدأ (مسیر، provider، store، …) است.
> فاز A وقتی تمام است که ستون «A✔» همهٔ ردیف‌ها پر باشد.
>
> **ستون وضعیت از شواهد ایستا است** (import به `api`/store/hook در فایل‌های همان مسیر، ۱۴۰۵/۰۶/۲۲،
> HEAD `9b729c0`). **A0 باید هر ردیف را زنده در مرورگر تأیید کند** و ستون «A0» را پر کند — اگر
> شواهد ایستا غلط بود، وضعیت را اصلاح کن و دلیل بنویس.

**وضعیت:** ✅ به API وصل · 🟡 بخشی (بخش‌هایی static/placeholder) · ⬜ placeholder بدون API · ↪ redirect · 🗑 مرده/غیرفعال
**سرنوشت در A:** همه منتقل می‌شوند با **همان** رفتار (D10). placeholder به‌صورت placeholder. حذف فقط برای 🗑 تأییدشده در A0.
**ستون B:** مقصد استخراج در فاز B ([`PACKAGES.md`](./PACKAGES.md)) — «app» یعنی در اپ می‌ماند.

---

## ۱. مسیرها (۱۰۵ صفحه)

راستی‌آزمایی تعداد: `find /home/saeed/projects/shaback/frontend/app -name page.tsx | wc -l` → `105`

### A3 — ورود، ایتا، لندینگ، پوسته‌های عمومی

| مسیر | وضعیت | B | A0 | A✔ |
|---|---|---|---|---|
| `/signin` | ✅ (authStore: رمز، OTP پیامک/بله، OAuth گپ) | `@atlas/phone-auth` | | |
| `/signup` | ✅ (use-signup، آپلود/crop آواتار) | `@atlas/phone-auth` · `@atlas/uploader` | | |
| `/verify-otp` | ✅ | `@atlas/phone-auth` | | |
| `/reset-password` | ✅ | `@atlas/phone-auth` | | |
| `/oauth/gap/callback` | ✅ | `@atlas/phone-auth` | | |
| `/eitaa` | ✅ (initData → `/api/v1/auth/eitaa`، دیالوگ شماره) | `@atlas/mini-app` | | |
| `/` (landing) | ⬜ static (۱۹ فایل) | app | ✔ | |
| `/about-us` · `/post-schedule` · `/simultaneous-sending` · `/unified-comments` | ⬜ static | app | ✔ | |
| `/contact-us` | 🟡 فرم واقعی (`api.post` به `/api/v1/contact`)؛ reCAPTCHA در کد وصل نیست | app | ✖ فرم واقعی؛ reCAPTCHA وصل نیست (جزئیات: A0-placeholders.md #2) | |
| `/503` | ⬜ static | `@atlas/app-shell` | ✔ | |
| `/auth/account-deactivated` | ⬜ static (هدایت از `proxy.ts`) | app | ✔ | |
| `/welcome` | ✅ ویزارد آنبوردینگ (workspace → channel → done) | `@atlas/onboarding` | | |
| `/dashboard` | 🟡 `channel-stats`/`views-summary`/`earnings-chart`/`teams`/`highlights` واقعی (props از `api.get` در `dashboard-content.tsx`)؛ فقط `team-meeting` دمو (`ComingSoonOverlay`) | app | ✖ فقط team-meeting دمو، بقیه واقعی (جزئیات: A0-placeholders.md #5) | |

### A4 — پست، تقویم، کانال، امکانات

| مسیر | وضعیت | B | A0 | A✔ |
|---|---|---|---|---|
| `/posts` → `/posts/all` · `/posts/drafts` · `/posts/scheduled` | ✅ (پوستهٔ نازک روی `posts/components`، فیلتر، صفحه‌بندی، کارت/ردیف) | app + `@atlas/composer` | | |
| `/posts/create` · `/posts/[id]/edit` | ✅ آهنگساز: autosave ۶۰ث، ماتریس قابلیت پلتفرم، آپلود با پیشرفت، پیش‌نمایش، زمان‌بندی، هشتگ، دسته‌بندی | `@atlas/composer` · `@atlas/uploader` | | |
| `/calendar` | ✅ ماه/هفته/روز/agenda، drag-reschedule optimistic، مناسبت‌ها + مناسبت سفارشی | `@atlas/calendar` | | |
| `/channels` · `/channels/all` | ✅ فهرست، toolbar، صفحه‌بندی | app | | |
| `/channels/connect` | ✅ انتخاب پلتفرم | `@atlas/connect-wizard` | | |
| `/channels/[channelId]` · `/channels/[channelId]/edit` | ✅ | app | | |
| `/channels/eitaa/connect` | ✅ سه‌مرحله (token · bot · panel) | `@atlas/connect-wizard` | | |
| `/channels/rubika/connect` | ✅ + session | `@atlas/connect-wizard` | | |
| `/channels/{bale,gap,igap,soroush,aparat,wordpress}/connect` | ⬜ `ConnectPlaceholderPage` | `@atlas/connect-wizard` | ✔ | |
| `/channels/{eitaa,bale,rubika,gap,igap,soroush,aparat,wordpress}` | ✅ `PlatformChannelsPage` (۸ مسیر) | app | | |
| `/channels/{eitaa,bale,rubika,gap,igap,soroush,aparat,wordpress}/guide` | ⬜ راهنمای static (۸ مسیر) | app | ✔ | |
| `/channels/virasty` · `/channels/virasty/connect` · `/channels/virasty/guide` | ↪ redirect | app | | |
| `/features/channel-groups` | ✅ گروه، امضا، هشتگ پایه، تخصیص کانال | app | | |
| `/features/saved-replies` | ⬜ state محلی | app | ✔ | |
| `/features/tags` | ⬜ static | app | ✔ | |

### A5 — فضای کاری، صورت‌حساب، کیف پول، سایر

| مسیر | وضعیت | B | A0 | A✔ |
|---|---|---|---|---|
| `/workspace` · `/workspace/all` | ✅ | `@atlas/tenant` | | |
| `/workspace/create` · `/workspace/[workspaceId]/edit` · `/workspace/general` | ✅ (نوع personal/team/organization) | `@atlas/tenant` | | |
| `/workspace/members` · `/workspace/teams` | ✅ + `WorkspaceAccessGuard` | `@atlas/tenant` | | |
| `/workspace/channels` | ✅ | app | | |
| `/workspace/billing` · `/workspace/billing/plans` · `/workspace/billing/checkout` | ✅ پلن، درگاه، خلاصه | `@atlas/billing` | | |
| `/workspace/billing/enterprise` | ✅ کاملاً واقعی (`useBillingContext`/`use-billing-data.ts` → چند `api.get`) | `@atlas/billing` | ✖ ✅ واقعی، نه 🟡 (جزئیات: A0-placeholders.md #10) | |
| `/workspace/billing/basic` · `/workspace/billing/history` | ✅ واقعی (`useBillingContext` در `details.tsx`/`invoicing.tsx`/`plan.tsx`/`payment-methods.tsx`)؛ fallback محلی فقط برای حالت خالی | `@atlas/billing` | ✖ ✅ واقعی، نه ⬜ دمو (جزئیات: A0-placeholders.md #11) | |
| `/workspace/wallet` | ✅ تراکنش‌ها، شارژ Zibal | `@atlas/billing` | | |
| `/other/apps-extras` · `/other/beta-features` · `/other/refer` | ⬜ static | app | ✔ | |

### A6 — حساب کاربری، مدیریت

| مسیر | وضعیت | B | A0 | A✔ |
|---|---|---|---|---|
| `/account/home` → `/account/home/profile` · `/account/home/edit-profile` | 🟡 اطلاعات شخصی و `work` واقعی؛ `community-badges`/`connections`/`recent-uploads`/`contributors` دمو | app | ✖ work واقعی است، نه دمو (جزئیات: A0-placeholders.md #13) | |
| `/account/appearance` | 🟡 تم/چیدمان | `@atlas/app-shell` | ✔ | |
| `/account/notifications` | ✅ ترجیحات کانال اعلان | `@atlas/notifications` | | |
| `/account/referral` | ✅ | `@atlas/referral` | | |
| `/account/security/overview` | 🟡 احراز، نشست‌ها، دستگاه‌های مورد اعتماد (بخشی) | `@atlas/account-security` | ✔ | |
| `/account/security/device-management` · `/account/security/security-log` | ✅ | `@atlas/account-security` | | |
| `/account/security/backup-and-recovery` | ⬜ کاملاً دمو، صفر `api.` (`backup-data.ts` ۵۸۷ خط، کامنت صریح Mock) | `@atlas/account-security` | ✖ کاملاً دمو نه «عمدتاً»؛ خط واقعی ۵۸۷ نه ۵۸۴ (جزئیات: A0-placeholders.md #16) | |
| `/admin` | ✅ داشبورد مدیر | app | | |
| `/admin/users` · `/admin/users/[userId]` | ✅ | app | | |
| `/admin/roles` · `/admin/permissions/check` · `/admin/permissions/toggle` | ✅ | `@atlas/rbac-admin` | | |
| `/admin/plans` · `/admin/subscriptions` · `/admin/payments` | ✅ | `@atlas/billing` (بخش admin) | | |
| `/admin/workspaces` · `/admin/workspaces/[workspaceId]` (+ `overview` · `members` · `teams` · `teams/[teamId]` · `channels` · `channels/[channelId]` · `posts` · `posts/[postId]`) | ✅ (۱۰ مسیر) | app | | |

**جمع:** A3 = ۱۶ · A4 = ۴۲ · A5 = ۱۸ · A6 = ۲۹ → **۱۰۵**. اگر شمارش A0 عدد دیگری داد، اول این جدول اصلاح شود.

---

## ۲. سطوح غیرمسیری

| سطح | اجزا | B | A0 | A✔ |
|---|---|---|---|---|
| `proxy.ts` | مسیرهای عمومی، ۱۲ پیشوند غیرفعال → `/`، چک `is_active` از JWT کوکی | app (+ H1) | | |
| `app/api/session` | ست/پاک کوکی httpOnly | app (+ H1) | | |
| layout محافظت‌شده | گارد `hasCheckedAuth`، fetch workspace، ریدایرکت `/welcome`، قفل اشتراک منقضی، همگام رنگ کروم ایتا، back button ایتا | `@atlas/app-shell` · `@atlas/tenant` · `@atlas/mini-app` | | |
| پوسته `app/components/layouts/main` | sidebar · header · mega-menu (+mobile) · **bottom-nav** · toolbar · breadcrumb · footer · **subscription-status-widget** | `@atlas/app-shell` | | |
| topbar | اعلان (sheet + dropdown) · تیکت/چت زنده (`sheet-chat`، `live-chat-tab`، `my-tickets-tab`، `create-ticket-form`، `ticket-detail`) · منوی کاربر · apps | `@atlas/notifications` · `@atlas/support` · `@atlas/app-shell` | | |
| جست‌وجوی سراسری | `partials/dialogs/search` + `use-global-search` | `@atlas/global-search` | | |
| providers | eitaa · chatwoot · goftino · support-chat · navigation-loading · query (toast خطا) · settings · theme · i18n · tooltips · auth · modules(خالی) | پراکنده — ستون B ردیف‌های بالا | | |
| stores | `authStore` · `workspaceStore` · `accessStore` · `navigationStore` | `@atlas/phone-auth` · `@atlas/tenant` · `@atlas/rbac-admin` · `@atlas/mini-app` | | |
| `lib/axios.ts` | Bearer از localStorage، 401 → signin، **402 → toast تمدید** | `@atlas/api-shaback` `src/client.ts` | | |
| خطا | `ErrorBoundary` · `GlobalErrorInitializer` · `lib/global-error-handler.ts` → `POST /api/v1/monitoring/frontend-errors` | `@atlas/error-reporting` | | |
| hooks ایتا | `useEitaaBackButton` · `useEitaaTheme` · `useEitaaViewport` · `useEitaaHaptic` · `useEitaaClosingConfirmation` · `lib/eitaa/utils.ts` | `@atlas/mini-app` | | |
| hooks عمومی | `use-file-upload` · `use-upload-limits` · `use-recaptcha-v2` · `use-menu` · `use-notifications` · `use-notification-preferences` · `use-wallet` · `use-workspace-capabilities` · `use-navigation-loading` · … | ستون B ردیف‌های مرتبط | | |
| `components/common` | `adaptive-sheet` · `clock-time-picker` · `mobile-time-picker` · `jalali-date-picker` · `rich-text-editor` · `user-avatar` · `app-toast` · `recaptcha-popover` · `coming-soon-*` · … | `@atlas/app-shell` (sheet) · `@atlas/ui` (pickers) · `@atlas/composer` (editor) | | |
| `components/ui` (۷۹) | ۵۷ مشترک → `@atlas/ui` · ۲۲ ReUI فقط‌شبک → `@atlas/ui` از vendor · `calendar/` → `@atlas/calendar` · `file-upload.tsx` خالی | A2 | | |
| داده | `lib/iranian-occasions-data.ts` · `lib/jalali-calendar-utils.ts` · `platformCapabilities` در `post-form-shared.ts` | `contracts/*.json` پکیج مقصد | | |
| i18n | `fa.json` ۱۶۴۹ خط · `en.json` ۵۲۴ · `ar/de/es/ch` ۵۵ خطی (stub) | app | | |
| css | `eitaa.css` · `iranian.fonts.css` · `rtl.css` · `demos/main.css` · `config.reui.css` · components/* | app / `@atlas/app-shell` | | |
| `public/` | ۳۲MB — `media/brand-logos` (لوگوی پلتفرم‌ها)، `fonts`، `landing`، … | app | | |
| Sentry | `sentry.{client,server,edge}.config.ts` + `withSentryConfig` | سؤال A1 | | |
| سرویس بیرونی | Eitaa SDK · Chatwoot · Goftino · Google reCAPTCHA | T10 | | |

---

**آخرین به‌روزرسانی:** ۱۴۰۵/۰۶/۲۲
