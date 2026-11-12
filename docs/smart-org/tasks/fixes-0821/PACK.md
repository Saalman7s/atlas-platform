# smart-org / fixes-0821 — سه رفع پس از استقرار prod (`SMO-M53`)

spec: درخواست سعید ۱۴۰۵/۰۸/۲۱ (در گفتگوی SMO-M53): ۱) کد ورود از راه ربات شبک در بله به‌جای پیامک؛ ۲) ترتیب پیام‌های چت روی prod؛ ۳) فرود پس از ورود روی داشبورد و ستون دوم سایدبار مخصوص هر بخش. ترتیب: prod ی فعلی ⇒ این کارت‌ها ⇒ prod دوباره (هر دو استقرار کار CORE از راه PMO).
status: **فقط جدول مالکیت همین فایل.** Commit prefix: `fix(smart-org):` / `feat(smart-org):`.

## جدول مالکیت

| # | کارت | وضع | agent | موج | paths | commit |
|---|---|---|---|---|---|---|
| [1](cards/1.md) | ترتیب پیام کاربر و پاسخ در چت | ✅ | impl-build | 1 | `apps/smart-org/app/dashboard/chat/{queued-message.ts,components/session-chat.tsx,components/message-thread.tsx}`, `apps/smart-org/app/dashboard/chat/__checks__/**` | d9ac283b |
| [2](cards/2.md) | فرود روی داشبورد + ستون دوم بخش‌محور | ✅ | impl-feature | 1 | `apps/smart-org/app/dashboard/page.tsx`, `apps/smart-org/components/layouts/sidebar/**`, `apps/smart-org/config/menu.ts` | 2e0773a6 |
| [3](cards/3.md) | ارسال خودکار کد ۶رقمی | ✅ | impl-chore | 1 | `apps/smart-org/app/login/page.tsx` | ed84155c |
| [4](cards/4.md) | `@atlas/sms`: سفیر بله + زنجیره | ✅ | impl-build | 2 | `packages/core/sms/src/**` | cfeec368 |
| [5](cards/5.md) | ورود با کد بله، پشتیبان پیامک | ⛔ لغو (سعید: سفیر نه، ربات + start) | impl-feature | 3 | `apps/smart-org/lib/console/auth/otp.ts`, `apps/smart-org/app/login/page.tsx`, `apps/smart-org/.env.example` | — |
| [6](cards/6.md) | `@atlas/messenger`: ربات بله + حذف سفیر | ✅ | impl-build | 4 | `packages/core/messenger/**`, `packages/core/sms/src/**` | bb416a94 |
| [7](cards/7.md) | Prisma: پیوند پیام‌رسان + کانال کد | ✅ | impl-build | 4 | `packages/core/database/prisma/smart-org/**` | 291cf1e0 (`20261111230717_messenger_login`) |
| [8](cards/8.md) | (شکسته شد به 8a، 8b و 10؛ سعید ۰۸/۲۲: سفیر ⇒ ربات بله ⇒ روبیکا ⇒ پیامک) | — | — | — | — |
| [8a](cards/8a.md) | زنجیره‌ی کد: سفیر ⇒ ربات بله ⇒ روبیکا ⇒ پیامک | ✅ | impl-build | 5 | `apps/smart-org/lib/messenger/**`, `apps/smart-org/lib/console/auth/otp.ts`, `apps/smart-org/app/api/auth/{login/start,messenger}/**`, `apps/smart-org/app/api/console/unlock/send/route.ts`, `apps/smart-org/{package.json,.env.example}`, `pnpm-lock.yaml` | 03b9b91e, 1832a04c, 18c3f674, a6725db1 |
| [8b](cards/8b.md) | ورود: کانال کد + اتصال اختیاری بله/روبیکا | ✅ | impl-feature | 7 | `apps/smart-org/app/login/**` | e24e5558 |
| [10](cards/10.md) | `@atlas/sms`: برگرداندن سفیر | ✅ | impl-build | 5 | `packages/core/sms/src/**` | 65c58614 |
| [11](cards/11.md) | `@atlas/messenger`: روبیکا (`@AiOrgBot`) | ✅ | impl-build | 5 | `packages/core/messenger/**` | 72323ce4 |
| [12](cards/12.md) | روبیکا در زنجیره‌ی کد | ✅ | impl-build | 6 | `packages/core/database/prisma/smart-org/**`, `apps/smart-org/{prisma,lib/messenger,lib/console/auth/otp.ts,app/api/auth}/**`, `apps/smart-org/app/api/console/unlock/send/route.ts` | 9d678297 (`20261112002336_messenger_cursor_text`), c6b9f166, 6f270cd6, 50b32f7a |
| [13](cards/13.md) | `@atlas/sms`: سفیر v3 (`api-access-key`+`bot_id`) | ✅ | impl-build | 6 | `packages/core/sms/src/**` | ee0b421d, b6656cbb |
| [14](cards/14.md) | اتصال فقط پس از ورود + ترجیح کانال کد کاربر | ✅ | impl-build | 8 | `packages/core/database/prisma/smart-org/**`, `apps/smart-org/{prisma,lib/messenger,lib/console/auth/otp.ts,app/api/auth,app/api/account/messengers,app/api/account/login-preference}/**`, `apps/smart-org/app/api/console/unlock/send/route.ts`, `apps/smart-org/.env.example` | 888951e6 (`20261112012504_user_login_code_preference`), b0ee9283, 6b63a6e6 |
| [15](cards/15.md) | حساب: امنیت و پیام‌رسان‌ها (از شبک) | ✅ | impl-metronic | 9 | `apps/smart-org/app/dashboard/account/security/**` | 9682ccda |
| [17](cards/17.md) | حساب: پروفایل، تنظیمات، ناوبری (کل account شبک) | ✅ | impl-metronic | 9 | `apps/smart-org/app/dashboard/account/**` (جز security), `apps/smart-org/app/api/account/profile/**`, `apps/smart-org/components/layouts/sidebar/sidebar-user-menu.tsx`, `apps/smart-org/config/menu.ts` | 626621be, 79b3f677, e71e0225, ad95f933 |
| [16](cards/16.md) | ورود: برداشتن کادر اتصال، متن «دستیار سازمان» | ✅ | impl-chore | 9 | `apps/smart-org/app/login/**` | c9a85ec9 |
| [9](cards/9.md) | «به‌زودی» با الگوی Metronic | ✅ | impl-feature | 4 | `apps/smart-org/components/layouts/sidebar/sidebar.tsx` | f3e013ac |

## قاعده‌های خانه — در هر پرامپت واگذاری تکرار شود

1. checkout مشترک روی `main`: فقط `git add <مسیر خودت>`، `git status` پیش از کامیت، `git commit -- <paths>`؛ push/برنچ/worktree نه.
2. **`ledger.sh` نزن** (نه claim، نه add-session) — دفتر مال مدیر است.
3. ۳۰۱۹، ۳۰۲۹ (prod)، ۴۰۳۶ و `svc-*` زنده‌اند: هیچ restart/kill/`pkill`؛ `next dev` بالا نیاور.
4. کارت پنل = پیاده‌سازی + tsc (`cd apps/smart-org && ../../node_modules/.bin/tsc --noEmit -p .`)؛ سعید روی 3019 می‌سنجد.
5. نزدیک ~۷۰ فراخوانی ابزار ⇒ گزارش نیمه‌کاره.
