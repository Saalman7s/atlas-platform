# HANDOFF — ETB-M17: صف تأیید ثبت‌نام در صفحه‌ی کارکنان (۱۴۰۵/۰۸/۱۷)

> production روی `9678f9c1` (کد = `b870408d`؛ کامیت بعدی فقط docs). push نشد. دسترسی: `ssh -F ~/.claude/jobs/66438afd/tmp/ssh.cfg tav`.

## انجام شد
| کار | وضع |
|---|---|
| نوار صف تأیید | `b870408d` — `apps/etebar/app/dashboard/personnel/page.tsx`: Alert warning/light بالای کارت‌ها «N ثبت‌نام منتظر تأیید» + «بررسی صف» ⇒ `/dashboard/personnel/registration-approvals`. فقط `IDENTITY_ADMIN_ROLES`؛ شمارش با همان `getOrgFilter` ی `GET /api/personnel/registration-approvals`؛ صف خالی ⇒ نیست. منوی کناری دست نخورد (تصمیم سعید). `data-testid="pending-registrations-alert"` |
| تست dev سرتاسری | سبز (`9678f9c1`: `docs/etebar/testing/flows/wave-m17.json` + BROWSER_NOTES): خارج از فهرست ⇒ PENDING ⇒ ورود ۴۲۳ ⇒ نوار «۱ ثبت‌نام…» ⇒ صف ⇒ تأیید ⇒ نوار رفت ⇒ ورود ⇒ `/dashboard/overview`. فرد تست dev: 1000000001 / 09120000031 / Test@12345. تنظیمات dev برگشت (ردیف‌ها حذف ⇒ پیش‌فرض) |
| deploy یازدهم | تأیید سعید از PMO-M34. build روی dev (`turbo-build.sh etebar`، بی push) ⇒ `docker save \| gzip \| ssh tav docker load` ⇒ `atlas/etebar:local`. بکاپ `/opt/atlas-stack/backup/etebar-deploy-etbm17-14050817/etebar_db-pre-etbm17-20261108T0542Z.dump` (+ compose و `.env`)؛ rollback: `docker tag atlas/etebar:rollback-etbm17 atlas/etebar:local` + `cd /opt/atlas-stack && sudo -n docker compose up -d --no-build --no-deps --force-recreate etebar` (= `feae2301`). migration نداشت؛ فقط etebar دوباره شروع شد؛ healthy؛ دود: `/` و `/login` 200، `/dashboard/*` بی کوکی 307 ⇒ login، API صف 401 |

## باز
1. **پیامک تأیید/رد ثبت‌نام نمی‌رود** — `ETEBAR_SMS_REGISTRATION_{APPROVED,REJECTED}_TEMPLATE_ID` نه در dev نه در prod؛ کد فقط لاگ skip می‌زند. سعید قالب‌های SMS.ir (`#NAME#` `#TENANT#`، `lib/registration/approval-sms.ts`) را می‌سازد و شناسه می‌دهد ⇒ در `/opt/atlas-stack/.env` و recreate ی etebar.
2. پنهان بودن نوار برای OPERATOR تست مرورگری نشد (fixture ی OPERATOR در dev نیست)؛ از کد: شرط `IDENTITY_ADMIN_ROLES`.
3. نوار روی prod با داده‌ی واقعی دیده نشد (PENDING=۰ هنگام deploy).
4. بازهای ۲–۳ ی HANDOFF_ETB-M16 (داده‌ی دستی، کیف پول زحل) سر جایشان.
