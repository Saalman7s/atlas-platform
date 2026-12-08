# رشدانه — نقشهٔ پیاده‌سازی (گام نخست)

## وضعیت (به‌روزرسانی)
پورت کامل انجام شد: اپ `apps/roshdaneh` شامل تمام فیچرهای roshdaneh + تب میزبان (پورت کامل از apps/mizban).
- Prisma schema: `packages/core/database/prisma/roshdaneh/schema.prisma` (تمام entityهای roshdaneh) + mizban DB جداگانه
- Routes: پیاده‌سازی شده (101 مسیر در build)
- Auth: @atlas/auth (NextAuth) — ثبتنام Bale SMS OTP حفظ شده
- Mizban: APIهای `/api/mizban/*` + صفحات `/dashboard/roshdaneh/mizban/*`
- Build: ✅ passes (typecheck + next build)

## فیچرهای roshdaneh (برای پیاده‌سازی توسط Copilot/Kilo/Buffy)

| # | فیچر | Route | اولویت | وضعیت |
|---|-------|-------|--------|-------|
| 1 | خانه (Home) | /dashboard | بالا | placeholder |
| 2 | کتاب‌ها (Books) | /dashboard/books | بالا | placeholder |
| 3 | کتابخانه (Library) | /dashboard/library | بالا | placeholder |
| 4 | فید اجتماعی (Feed) | /dashboard/feed | بالا | placeholder |
| 5 | نوشتن پست (Compose) | /dashboard/compose | متوسط | placeholder |
| 6 | اهداف مطالعه (Goals) | /dashboard/goals | متوسط | placeholder |
| 7 | رشد و XP (Growth) | /dashboard/growth | متوسط | placeholder |
| 8 | پروفایل (Profile) | /dashboard/profile | بالا | placeholder |
| 9 | اعلان‌ها (Notifications) | /dashboard/notifications | متوسط | placeholder |
| 10 | پیام‌ها (Messages) | /dashboard/messages | متوسط | placeholder |
| 11 | جست‌وجو (Search) | /dashboard/search | متوسط | placeholder |
| 12 | چالش‌ها (Challenges) | /dashboard/challenges | پایین | placeholder |
| 13 | فروشگاه (Shop) | /dashboard/shop | پایین | placeholder |
| 14 | نقدها (Reviews) | /dashboard/reviews | متوسط | placeholder |
| 15 | تنظیمات (Settings) | /dashboard/settings | پایین | placeholder |
| 16 | درباره (About) | /dashboard/about | پایین | placeholder |

## قوانین یکپارچه‌سازی
- گرافیک و امکانات Roshdaneh+ (Metronic) حفظ شود.
- فیچرها و دسته‌بندی‌های roshdaneh تغییر نکنند.
- ثبتنام: از Roshdaneh+ (@atlas/auth) استفاده شود، نه roshdaneh.
- داده‌ها: Prisma + PostgreSQL (schema: roshdaneh).

## وظایف پیشنهادی برای Copilot/Kilo
هر فیچر را می‌توان به صورت مستقل پیاده‌سازی کرد:
- UI: صفحات placeholder را با کامپوننت‌های Metronic پر کنید.
- API: Route handlers در app/api/roshdaneh/... بسازید.
- Data: از db (Prisma) استفاده کنید.

## پورت dev
- 3022 (apps/roshdaneh)
