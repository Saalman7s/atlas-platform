# etebar / landing — پایه‌ی صفحه‌ی فرود برای تعاونی گاز
spec: docs/etebar/features/landing.md · manager: ETB-M1 → ETB-M2 → ETB-M3
copy reference (pattern, not code): apps/vakil-yar/app/(landing)/ + docs/vakil-yar/features/landing-and-mobile-nav.md §۴، §۵، §۷، §۷-۱
parallel sessions: 1. Commit prefix: `feat(etebar):`. Commit on main, no branch, no push.
dev: container `atlas-etebar-dev` → http://localhost:3002 (LAN: http://192.168.2.11:3002). No pnpm inside dev containers — call node_modules/.bin directly.

| # | paths | agent | status | commit |
|---|---|---|---|---|
| 1 | apps/etebar/app/(landing)/** · apps/etebar/config/landing.ts · apps/etebar/app/page.tsx (delete/move) · apps/etebar/proxy.ts (public `/` only) · apps/etebar/.env*.example (landing vars only) · apps/etebar/app/robots.ts / sitemap.ts if needed | impl-build (opus) | ✅ | 4db78994 · 1de431f4 |
| 2 | apps/etebar/config/landing.ts · apps/etebar/app/(landing)/** | impl-build (opus) | ✅ (کارگر ETB-M1؛ تست پذیرش از کارگر ETB-M2: tsc/eslint صفر، بی سرریز 375/768/1024/1440) — eslint در `apps/etebar/node_modules/.bin`، نه ریشه | 95c435f1 |
| 3 | apps/etebar/app/(auth)/login/** · apps/etebar/app/(auth)/register/** (callbackUrl only) | impl-feature | ✅ | 223f6823 · 7a8a3f55 (hardening) |
| 4 | read-only | impl-verify | ✅ دور ۲ با Playwright: بی سرریز 375/768/1440، console صفر، منو/FAQ/لنگرها، callbackUrl امن و ناامن، واردشده `/`⇒داشبورد. یافته‌ها ⇒ کارت ۵ | — |
| 5 | faq.tsx · (auth)/login/page.tsx · proxy.ts (redirect login) | impl-feature | ✅ tsc/eslint صفر · `/dashboard/my-shares` ⇒ `/login?callbackUrl=…` · FAQ اول باز (Playwright) | e0736633 |
| deploy | production تعاونی (`/opt/atlas-stack`) — تأیید سعید ۰۷/۲۷؛ مسیر در HANDOFF | ETB-M3 | ✅ ۱۴۰۵/۰۷/۲۸: build روی dev (`--add-host host.docker.internal:host-gateway`، رجیستری‌های پیش‌فرض کار کردند) ⇒ save\|ssh\|load (۱:۱۲) ⇒ `up --no-deps --force-recreate etebar`؛ healthy، بقیه‌ی کانتینرها دست‌نخورده، migration در انتظار نبود. بیرونی (Playwright از پشت آروان): `/` لندینگ ۲۰۰، ۷ بخش، سرریز ۰ در ۳۷۵/۱۴۴۰، console صفر، `/dashboard/my-shares` ⇒ `/login?callbackUrl=…`. برگشت: `docker tag atlas/etebar:rollback-14050728 atlas/etebar:local` + همان up؛ بکاپ `/opt/atlas-stack/backup/etebar-deploy-14050728/` | ایمیج از 04b816d1 |
