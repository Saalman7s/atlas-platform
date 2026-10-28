# کارت — نقش PERSONNEL به API ی مدیریتی پرسنل دسترسی دارد (امنیتی، اولویت ۱)

> کشف: ETB-M4، تست سرتاسری dev، ۱۴۰۵/۰۸/۰۴. **رفع نشده** — بزرگ‌تر از رفع درجا (نیاز به ممیزی همه‌ی routeها).

## مشاهده (dev، سنجیده)

با نشست یک عضو عادی (`role: PERSONNEL`، ورود با OTP):

| درخواست | انتظار | واقعی |
|---|---|---|
| `POST /api/personnel` (ساخت پرسنل) | 403 | **201** — رکورد ساخته شد |
| `GET /api/personnel` (فهرست) | 403 | **200** — فهرست پرسنل سازمان، با کد ملی و موبایل |

علت: `apps/etebar/app/api/personnel/route.ts` در `GET`/`POST` فقط `getServerSession` می‌خواند و نقش را نمی‌سنجد؛
`proxy.ts` فقط «وجود کوکی نشست» را چک می‌کند. بازتولید: `apps/etebar/scripts/e2e-phase-a/authz.mjs`.

## اثر روی production

ثبت‌نام عمومی اعضا باز است (حدود ۳۳۰۰ عضو فعال از فهرست bazaar وارد شده، ETB-M3) ⇒ هر عضو ثبت‌نام‌کرده
می‌تواند کد ملی/موبایل همه را بخواند. همین الگو احتمالاً در `[id]`، `bulk-import`، `roster-import`، `normalize`
و routeهای دیگر هست — و کنار یافته‌ی قبلی `app/api/files/[...path]` (ROADMAP، «اولویت ۱ امنیتی»).

## کار

1. فهرست همه‌ی `app/api/**/route.ts` که `requireRole`/چک نقش ندارند (`grep -L "requireRole\|FULL_ACCESS_ROLES\|ADMIN_ROLES"`) و جدا کردن routeهای self-service (`/me`، `shares/me`، `shares/purchase`، `upload`).
2. افزودن `requireRole([...])` به routeهای مدیریتی (الگو: `app/api/settings/route.ts`).
3. تست: `authz.mjs` باید 403 بدهد؛ پنل مدیر و پنل شخصی پرسنل با Playwright سالم بمانند.
4. deploy فقط با تأیید سعید.
