# رشدانه+ — فهرست کارهای باقی‌مانده (Brainstorm)

این سند ایده‌ها و کارهای باقی‌مانده را برای اولویت‌بندی جمع‌آوری می‌کند.
تاریخ: ۱۱ دسامبر ۲۰۲۶. شاخهٔ کاری: `feat/salman/bonyad-bale-otp`.

## وضعیت فعلی (خلاصه)

- گزارش تغییرات حضور و غیاب (audit) با فیلتر/جست‌وجو/CSV/URL-state کامل شد.
- مدیریت باشگاه، اعتکاف، جست‌وجوی یکپارچه، بکاپ/retention، push، reconciliation پرداخت اعتکاف پیاده شدند.
- permission helpers متمرکز شدند (`isOrgAdmin`).
- سرور تولید روی `192.168.254.32:3022` با `next start` اجرا می‌شود.
- تست‌ها: ۲۱ فایل / ۵۹ تست پاس (با هر دو env DB).
- typecheck و build پاس.

## گروه ۱ — پایداری و کیفیت (پیش از بهره‌برداری)

1. **تست‌های ایزولاسیون tenant** — اطمینان از اینکه مدیر باشگاه A نمی‌تواند دادهٔ باشگاه B را ببیند/تغییر دهد. سناریوهای API-level برای scope (organizationId/clubId).
   - تلاش: متوسط. ریسک: بالا (امنیت داده).
2. **دسترسی‌پذیری (a11y)** — صفحات audit، search، clubs با screen reader/keyboard. ARIA labels، focus management، contrast. WCAG 2.1 AA.
   - تلاش: متوسط. ریسک: متوسط.
3. **بازیابی بکاپ (restore)** — endpoint/script برای restore از بکاپ‌های JSON (backup/route.ts تولید می‌کند) + تست restore روی DB خالی.
   - تلاش: متوسط. ریسک: بالا (بدون restore، بکاپ بی‌فایده است).
4. **تست‌های E2E جریان ورود + حضور و غیاب** — Playwright/Cypress برای login → register session → audit. الان فقط unit/integration.
   - تلاش: زیاد. ریسک: متوسط.

## گروه ۲ — قابلیت‌های کاربری

5. **خروجی CSV اعضای باشگاه** — مانند audit CSV، export اعضا با فیلترهای club/role/status.
   - تلاش: کم. ریسک: کم.
6. **داشبورد trend حضور (analytics)** — نمودار trend هفتگی/ماهانهٔ حضور، تأخیر، عذر. analytics موجود است؛ اضافه کردن view.
   - تلاش: متوسط. ریسک: کم.
7. **پورتال والدین** — مشاهدهٔ حضور فرزند، گزارش هفتگی (digest موجود). صفحهٔ اختصاصی + اعلان.
   - تلاش: زیاد. ریسک: متوسط.
8. **همگام‌سازی آفلاین** — cache داده‌های حضور/اعضا برای کار بدون شبکه، sync بعد از اتصال. Service worker + IndexedDB.
   - تلاش: زیاد. ریسک: بالا (پیچیدگی conflict resolution).

## گروه ۳ — زیرساخت و عملیات

9. **HTTPS + دامنهٔ عمومی** — پروکسی (Nginx/Caddy) برای HTTPS (پوش و سرویس‌ورکر نیاز دارند). الان فقط HTTP داخلی.
   - تلاش: متوسط. ریسک: متوسط.
10. **VAPID / پوش روی دستگاه واقعی** — تولید کلیدها، تست subscribe + push روی دستگاه HTTPS. مستندات موجود (PUSH_NOTIFICATIONS.md).
    - تلاش: کم. ریسک: کم (مستندات کامل).
11. **Cutover دادهٔ پوش** — migration script `migrate-push-to-bonyad.ts` روی production (push data به bonyad_roshd_hosting_db). الان staging.
    - تلاش: کم. ریسک: متوسط.
12. **Cron خارجی** — الان cronها درون‌پروسه (instrumentation) هستند. برای مقیاس/پایداری، cron سیستمی یا scheduler خارجی.
    - تلاش: متوسط. ریسک: کم.
13. **مانیتورینگ/لاگ** — health endpoint، metrics، alerting (پورت ۳۰۲۲، 5xx، jobهای failed).
    - تلاش: متوسط. ریسک: کم.

## گروه ۴ — گسترش (اختیاری)

14. **پرداخت اعتکاف production-ready** — تنظیم ZIBAL_MERCHANT_ID واقعی، migration `20261209150000_add_zibal_payments` روی DB عملیاتی، تست end-to-end.
    - تلاش: کم. ریسک: متوسط (مالی).
15. **برنامهٔ واقعی اعتکاف** — زمان/مکان/ظرفیت/هزینه توسط مدیر مجاز (دادهٔ واقعی، نه seed).
    - تلاش: کم (کار مدیر، نه کد).
16. **پورتال والدین (پیشرفته)** — اعلان پوش برای والدین، گزارش هفتگی (digest موجود).
17. **i18n کامل** — بررسی رشته‌های فارسی hardcode.

## پیشنهاد اولویت (پیشنهادی)

**Sprint بعد (کوتاه‌مدت):** 3 (restore), 5 (CSV اعضا), 10 (VAPID), 11 (cutover پوش), 14 (Zibal واقعی).
**میان‌مدت:** 1 (tenant isolation tests), 2 (a11y), 6 (trend dashboard), 9 (HTTPS).
**بلندمدت:** 7 (parent portal), 8 (offline sync), 12 (cron خارجی), 13 (monitoring).

## یادداشت

- هر تغییر باید طبق AGENTS.md به هر دو remote (origin, github) push شود.
- قبل از بهره‌برداری: build/typecheck/lint پاس، migration rehearsal روی DB staging، OTP/config تست.
- مستندات مرتبط: `docs/roshdaneh/PRODUCTION_SERVER.md`, `PUSH_NOTIFICATIONS.md`, `IMPLEMENTATION_MAP.md`.
