# aatilis-panel / consolidation — merge `onboarding-uzify` into `aatilis-panel`
brief: docs/aatilis-panel/CONSOLIDATION_BRIEF.md (§5 holds the three closed decisions) · architecture being retired: docs/onboarding-uzify/architecture/OVERVIEW.md
author: session `AAT-M1` (architect), 1405/07/18 (2026-10-10). No card touches production. Production deploy = Saeed's decision, via card 14's runbook.
copy reference: `apps/onboarding-uzify` (source of the landing) → `apps/aatilis-panel` (destination; route groups `(auth)` `(protected)` already exist, add `(public)`).
Commit prefix: per card (`refactor|feat|chore|docs(aatilis-panel|deploy|repo)`). Trailer: the one the worker contract specifies. Explicit `git add <path>` only; `git status` first.
`$SCRATCH` in a card = your session scratchpad directory. Parallel sessions: at most 3 at once (laptop). Dev stack = `docker compose -f docker-compose.dev.yml up -d aatilis-panel` (never bare `up -d`; `bazaar` stays up; `nexus` must be up before any host `pnpm`).

## Shared contract (cards refer to these names; do not rename)

| thing | value |
|---|---|
| surfaces | `public` (marketing, host in `PUBLIC_HOSTS`) and `panel` (every other host: localhost, IP, `panel.uzify.ir`). Unknown host = `panel`, so today's access paths keep working |
| env (runtime, server-side, NOT `NEXT_PUBLIC_*`) | `PUBLIC_HOSTS` default `uzify.ir,www.uzify.ir` · `PANEL_ORIGIN` default `https://panel.uzify.ir` · `PUBLIC_SITE_URL` default `https://uzify.ir` |
| dev values (docker-compose.dev.yml) | `PUBLIC_HOSTS=uzify.ir,uzify.localhost` · `PANEL_ORIGIN=http://localhost:3005` · `PUBLIC_SITE_URL=http://uzify.localhost:3005` |
| host detection | `Host` header only (port stripped, lowercased). `X-Forwarded-Host` is never read |
| public landing route | physical path `/landing` (`app/(public)/landing/page.tsx`); middleware rewrites `/` to it on the public host only, because `/` on the panel host is `app/page.tsx` |
| shared helper | `apps/aatilis-panel/lib/surface.ts` (created by card 05): `getSurface(host)`, `PUBLIC_ALLOW`, `PANEL_ANON_ALLOW` |
| deny marker | middleware's own 401/404/redirect carries header `x-surface-deny: <reason>`; routes that reach their own handler never carry it |
| dev test hosts | public = `-H 'Host: uzify.localhost:3005'`, panel = plain `localhost:3005`, both against `http://127.0.0.1:3005` |
| doc destination | `docs/onboarding-uzify/**` moves to `docs/aatilis-panel/uzify/**` (card 11) |
| rollback point | tag `pre-uzify-consolidation` + `docs/aatilis-panel/tasks/consolidation/ROLLBACK.md` (card 01) |
| no schema change | this pack changes no Prisma schema. Card 09 asserts `git diff pre-uzify-consolidation -- packages/core/database/prisma` is empty |

## Order and waves (cards sharing a path never run together)

```
W0  01
W1  02 ∥ 07 ∥ 08          (02 = panel layouts, 07 = account API, 08 = infra files: disjoint)
W2  03                    (needs 02)
W3  04 ∥ 05               (both need 03; 04 = (public) text, 05 = middleware + lib/surface)
W4  06                    (needs 05 for lib/surface, 08 for the dev env values)
W5  09  impl-verify       (needs 02-08; stop here if red, nothing below runs)
W6  10                    (needs 09 green; deletes the old app)
W7  11 ∥ 12 ∥ 14         (need 10; 14 needs only 09 and may start at W6)
W8  13                    (last: AGENTS.md; needs 10 and 11)
W1+ 15                    (added later; needs 07. Independent of 03-06, may run any time after 07)
```

Three stages Saeed asked for: base on this machine = W1-W4, full dev test = 09, production = card 14 (written, not executed).

## Ownership and status (the only place status lives)

| # | paths | agent | status | commit |
|---|---|---|---|---|
| [01](./cards/01.md) rollback point | `docs/aatilis-panel/tasks/consolidation/ROLLBACK.md` | impl-chore | ✅ | tag `pre-uzify-consolidation` @ `3512b961` |
| [02](./cards/02.md) split root providers | `apps/aatilis-panel/app/layout.tsx`, `providers/panel-providers.tsx`, `app/(auth)/layout.tsx`, `app/(protected)/layout.tsx`, `app/(protected)/protected-shell.tsx` | impl-build | ✅ | `9e8ae0d8` |
| [03](./cards/03.md) port landing to `(public)` | `apps/aatilis-panel/app/(public)/**`, `public/media/uzify/**` | impl-build | ✅ | `ace111cd` + `65bf0c4c` |
| [04](./cards/04.md) landing text to i18n catalog | `apps/aatilis-panel/app/(public)/**`, `i18n/messages/fa.json`, `lib/i18n/server-t.ts` | impl-feature | ✅ | `6dc46d8e` |
| [05](./cards/05.md) deny-by-default middleware | `apps/aatilis-panel/middleware.ts`, `lib/surface.ts`, `scripts/dev/check-surfaces.sh` | impl-build | ⬜ | |
| [06](./cards/06.md) host-aware sitemap and robots | `apps/aatilis-panel/app/sitemap.ts`, `app/robots.ts` | impl-feature | ⬜ | |
| [07](./cards/07.md) one account-creation path | `apps/aatilis-panel/lib/create-account.ts`, `app/api/auth/signup/route.ts`, `app/api/auth/register/route.ts`, `apps/aatilis-panel/scripts/backfill-basic-subscriptions.sql` | impl-build | ✅ | `565eacf1` |
| [15](./cards/15.md) resend must not fake success | `apps/aatilis-panel/lib/create-account.ts`, `app/api/auth/signup/route.ts` | impl-chore | ⬜ | added by manager from card 07's report |
| [08](./cards/08.md) retire infra touchpoints | `docker-compose.dev.yml`, `docker-compose.prod.yml`, `docker-compose.etebar-onprem.yml`, `docker/docker-bake.hcl`, `scripts/deploy/{turbo-build,deploy,deploy-onprem-remote}.sh`, `.claude/launch.json` | impl-build | ✅ | `69eb9022` |
| [09](./cards/09.md) dev verification | none (read-only) | impl-verify | ⬜ | |
| [10](./cards/10.md) delete the old app | `apps/onboarding-uzify/**`, `pnpm-lock.yaml`, `package.json` | impl-build | ⬜ | |
| [11](./cards/11.md) move the docs | `docs/onboarding-uzify/**`, `docs/aatilis-panel/uzify/**`, link fixes in the files listed in the card | impl-feature | ⬜ | |
| [12](./cards/12.md) stale code references | six comment-only files listed in the card | impl-chore | ⬜ | |
| [13](./cards/13.md) AGENTS.md | `AGENTS.md` | impl-feature | ⬜ | |
| [14](./cards/14.md) production runbook (not executed) | `docs/aatilis-panel/deployment/UZIFY_CONSOLIDATION_RUNBOOK.md` | impl-build | ⬜ | |

## تصمیم‌های من و دلیلشان

هر مورد را مدیر می‌تواند رد کند؛ شمارهٔ کارتِ اثرپذیر کنارش است.

1. **جای pack.** قالب مخزن (`IMPLEMENTATION_MANAGEMENT.md` §۴) `tasks/<phase>/PACK.md` + `cards/NN.md` است، نه یک فایل `PACK_CONSOLIDATION.md`. پس `docs/aatilis-panel/tasks/consolidation/PACK.md` نوشتم و لینک `CONSOLIDATION_BRIEF.md` §۵ را اصلاح کردم. کارت‌ها انگلیسی‌اند (قاعدهٔ زبان §۴-۰)؛ این بخش فارسی است چون خوانندهٔ آن مدیر است.
2. **دو روتِ ثبت‌نام: `signup` کانونی می‌ماند، `register` alias منسوخ می‌شود، نه حذف و نه ادغام فایل (کارت ۰۷).** دلیل: سنجش نشان داد صفحهٔ `/signup` خودِ پنل `/api/auth/signup` را صدا می‌زند و کاربری که می‌سازد `Subscription` ندارد، پس اولین `POST /api/sites` او ۴۰۳ می‌خورد. یعنی مسئله «قیف uzify کدام را صدا بزند» نبود؛ هر دو مسیر باید یک تابع واحد (`createAccount`) را صدا بزنند که User + اشتراک BASIC را در یک تراکنش می‌سازد. `register` تا صفر-بودن لاگ production می‌ماند چون ممکن است مصرف‌کنندهٔ بیرونی داشته باشد؛ قراردادهای پاسخ هر دو مسیر دست‌نخورده‌اند. برای کاربران قدیمیِ بی‌اشتراک: اسکریپت SQL با حالت پیش‌فرض dry-run، و اجرا روی production فقط تصمیم سعید (کارت ۱۴ گام ۷).
3. **CORS کامل حذف می‌شود و هیچ مصرف‌کنندهٔ بیرونی پیدا نشد.** دکمه‌های CTA لندینگ (`cta-section.tsx`، `hero-section.tsx`) هنوز `disabled` هستند و هیچ کامپوننتی `fetch` نمی‌زند؛ قیف (UZ-07) هرگز ساخته نشده. پس حذف CORS ریسک مصرف‌کنندهٔ گمشده ندارد. دکمه‌ها را در این pack فعال نکردم (گسترش دامنه است): سؤال برای سعید.
4. **ثبت‌نام روی میزبان عمومی وجود ندارد؛ CTA ها (وقتی فعال شوند) به `${PANEL_ORIGIN}/signup` می‌روند.** چون «میزبان عمومی هیچ surface احراز هویتی ندارد»، حتی `register` هم روی `uzify.ir` ۴۰۴ است. `/signin` و `/signup` روی میزبان عمومی با ۳۰۸ به پنل می‌روند تا لینک‌های قدیمی نشکنند (کارت ۰۵).
5. **`/` تصادم دارد و مسیر `/landing` ساختم (کارت‌های ۰۳ و ۰۵).** `app/page.tsx` پنل همان `/` است (redirect به `/signin`)، پس دو route group نمی‌توانند هر دو `/` داشته باشند. صفحهٔ لندینگ فیزیکی روی `/landing` است و middleware فقط روی میزبان عمومی `/` را به آن rewrite می‌کند؛ روی میزبان پنل `/landing` ۴۰۴ است تا محتوای تکراری نسازد.
6. **تلهٔ پنهانی که در پرامپت نبود: layout ریشهٔ پنل.** `app/layout.tsx` همهٔ مسیرها را در QueryProvider/`SessionProvider`/… می‌پیچد و `<html>` فاقد `lang`/`dir` است. اگر لندینگ مستقیماً داخلش می‌رفت، (الف) هر بازدید مارکتینگ `/api/auth/session` را صدا می‌زد = surface احراز هویت روی میزبان عمومی، (ب) HTML سروری بدون `lang="fa" dir="rtl"` می‌رفت = پسرفت SEO. پس کارت ۰۲ providerها را به `providers/panel-providers.tsx` می‌برد و فقط `(auth)` و `(protected)` را می‌پوشاند. گزینهٔ رد‌شده: چند root layout (نیاز به جابه‌جایی `(auth)`/`(protected)` و مشکل `not-found` سراسری).
7. **تشخیص میزبان فقط از `Host`، هرگز `X-Forwarded-Host`؛ میزبان ناشناخته = پنل.** دلیل: spoofing و نیز اینکه localhost/IP/`panel.uzify.ir` همان‌طور که امروز کار می‌کنند ادامه دهند. بها: اگر aaPanel هدر `Host` واقعی را عبور ندهد، `uzify.ir` پنل را نشان می‌دهد (پشت لاگین، ولی غلط). این را کارت ۱۴ گام ۳ قبل از retarget می‌سنجد؛ در مخزن قابل سنجش نیست.
8. **allowlist ناشناس پنل از سنجش واقعی ۷۸ route درآمد**، نه حدس: `/api/auth/**`, `health`, `init`, `payment/zibal/verify`, `webhooks/**`, `db-manager/**` (پروکسی phpMyAdmin با session خودش؛ رفتار حفظ شد و برای بازبینی علامت خورد), و `files/**` به شرط خواندن `getFileManagerAuthContext`. بقیه با deny-by-default session می‌خواهند.
9. **سرنوشت `docs/onboarding-uzify/`: `git mv` به `docs/aatilis-panel/uzify/` با بنر «بخش‌های CORS/Handoff/پورت ۳۰۱۷ منسوخ»، نه بایگانی و نه stub (کارت ۱۱).** دلیل: طراحی ArvanCloud، نیت‌فرم و تاریخچهٔ UZ-xx محصولی است که حالا مال پنل است؛ قاعدهٔ DRY جای دوم/stub نمی‌خواهد. تاریخچه حذف نمی‌شود (UZ-03 فقط `superseded` می‌شود).
10. **حذف اپ پیش از اثبات dev ممنوع است:** کارت ۱۰ فقط بعد از سبز بودن کارت ۰۹ اجرا می‌شود. `pnpm install` کامل روی هاست ممنوع (کانتینرهای bazaar و… `./node_modules` را bind-mount دارند)؛ فقط `--lockfile-only` با گارد «صفر خط افزوده».
11. **کارت ۰۹ شامل `next build` است**، چون خطر واقعی production-only است (`headers()` در robots، standalone، middleware). قیدش: اول کانتینر dev باید متوقف شود چون `.next` هاست همان bind mount است. این یک build محلی کد است نه image production، پس با قاعدهٔ ۳ نمی‌خورد.
12. **متن لندینگ به `fa.json` می‌رود با helper سروری** (`lib/i18n/server-t.ts`)، چون `react-i18next` پنل فقط کلاینتی است و لندینگ برای SEO باید SSR باشد. فقط `fa` (بقیه fallback). تست: خروجی HTML کلمه‌به‌کلمه یکسان.
13. **فونت:** `next/font/google` Vazirmatn حذف می‌شود چون ریشهٔ پنل `css/fonts/vazirmatn.css` را از قبل بار می‌کند (از build آفلاین هم جلوگیری می‌کند).

## سؤال‌هایی که از مخزن جواب نگرفتند (برای سعید)

- aaPanel هدر `Host` را عبور می‌دهد؟ و الان `uzify.ir` واقعاً به ۳۰۱۷ می‌رود یا هنوز stopgap ۳۰۱۶ (UZ-02 می‌گوید retarget عمداً عقب افتاد؛ پرامپت می‌گوید ۳۰۱۷)؟ کارت ۰۱ و ۱۴ هر دو را ثبت/بررسی می‌کنند.
- دکمه‌های CTA لندینگ همین حالا فعال شوند و به `/signup` پنل بروند، یا منتظر UZ-07؟
- کاربران قدیمیِ `signup` در production اشتراک BASIC ۳۰ روزه بگیرند؟ (عدد را dry-run می‌دهد.)
- `www.uzify.ir` وجود دارد؟ (در پیش‌فرض `PUBLIC_HOSTS` گذاشتم؛ بی‌ضرر است.)
- `Co-Authored-By`: پرامپت `Claude Opus 5` می‌خواهد ولی کارگرها Sonnet/Haiku‌اند؛ pack فقط به قرارداد کارگر ارجاع می‌دهد.
- `docker/prod/Dockerfile.static` بعد از این دیگر مصرف‌کننده‌ای دارد؟ کارت ۰۸ گزارش می‌کند، حذفش با مدیر.
