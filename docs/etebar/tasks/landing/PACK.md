# etebar / landing — پایه‌ی صفحه‌ی فرود برای تعاونی گاز
spec: docs/etebar/features/landing.md · manager: ETB-M1
copy reference (pattern, not code): apps/vakil-yar/app/(landing)/ + docs/vakil-yar/features/landing-and-mobile-nav.md §۴، §۵، §۷، §۷-۱
parallel sessions: 1. Commit prefix: `feat(etebar):`. Commit on main, no branch, no push.
dev: container `atlas-etebar-dev` → http://localhost:3002 (LAN: http://192.168.2.11:3002). No pnpm inside dev containers — call node_modules/.bin directly.

| # | paths | agent | status | commit |
|---|---|---|---|---|
| 1 | apps/etebar/app/(landing)/** · apps/etebar/config/landing.ts · apps/etebar/app/page.tsx (delete/move) · apps/etebar/proxy.ts (public `/` only) · apps/etebar/.env*.example (landing vars only) · apps/etebar/app/robots.ts / sitemap.ts if needed | impl-build (opus) | ✅ | 4db78994 · 1de431f4 |
| 2 | apps/etebar/config/landing.ts · apps/etebar/app/(landing)/** | impl-build (opus) | 🔄 ETB-M1 background (بار دوم) | |
| 3 | apps/etebar/app/(auth)/login/** · apps/etebar/app/(auth)/register/** (callbackUrl only) | impl-feature | ✅ | 223f6823 · 7a8a3f55 (hardening) |
| 4 | read-only | impl-verify | ⬜ | |
