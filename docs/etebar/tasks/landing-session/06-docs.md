## کارت ۰۶ — سند هسته + به‌روزرسانی سندهای اعتبار

`agent:` impl-feature · `commit:` `docs:`
`paths:`
- `docs/core/auth/SESSION_AREA.md` (تازه)
- `docs/core/INDEX.md` (یک ردیف در «من می‌خواهم…» + یک ردیف در «ساختار»)
- `docs/etebar/features/landing.md` (یک بخش §۷ تازه در انتها)
- `docs/etebar/tasks/IMPLEMENTATION_MAP.md` (دو خط زیر «صفحات پیاده‌سازی شده»)
- `docs/etebar/deployment/CHECKLIST.md` (یک بخش تازه)

`copy:` ساختار سند core از `docs/core/COMING_SOON.md` (همان شکل: چه هست، API، چطور مصرف کنم،
چه چیزی را خودت نگه می‌داری). ردیف‌های `INDEX.md` به سبک ردیف‌های موجود همان دو جدول.

`spec:` `PACK.md` §۲ · §۳ · §۴ — سند **خلاصهٔ تصمیم‌ها را می‌نویسد، pack را کپی نمی‌کند**

`must:`
- `SESSION_AREA.md` **کوتاه** (≤ ۱۰۰ خط) و برای اپ دیگری که می‌خواهد همین کار را بکند:
  جدول API ی دو زیرمسیر (`@atlas/auth/session` و `/client`)، چهار قدم مصرف (اسکریپت بوت در
  layout، CSS ی دو اسلات، یک wrapper ی `'use client'` در اپ، یک endpoint ی `no-store`)،
  و **سه تله‌ای که در اعتبار واقعاً خورده شد**: حالت اولیهٔ ثابت `'pending'` (hydration)،
  ممنوعیت utility ی display ی Tailwind روی اسلات‌ها، و اجباری‌بودن dedupe برای چند نمونه.
  نمونهٔ کد اعتبار را با مسیر **ارجاع** بده، کپی نکن.
- بخش «دادهٔ خاص اپ در اپ می‌ماند» با یک جمله: هسته پوسته و کوکی را دارد، شکل payload را
  `SessionAreaEnvelope<T>` تعیین می‌کند، و `T` مال اپ است.
- `docs/etebar/features/landing.md` §۷: چهار-پنج خط — `/` دیگر redirect نمی‌کند، ISR است،
  دو جایگاه پویا، و پیوند به `../tasks/landing-session/PACK.md`. تصمیم ۲ ی §۲ آن سند
  («کاربر واردشده روی `/` → `/dashboard`») حالا **باطل** است و باید همان‌جا علامت بخورد،
  نه پاک شود.
- `deployment/CHECKLIST.md` بخش تازه «لندینگ ISR و env ی زمان build»:
  چهار env (`ETEBAR_LANDING_{NAME,SHORT_NAME,LOGO,SITE_URL}`) و `NEXTAUTH_URL` در زمان **build**
  خوانده می‌شوند و `docker/prod/Dockerfile` فقط `NEXT_PUBLIC_API_BASE_URL` و
  `NEXT_PUBLIC_PANEL_BASE_DOMAIN` را build-arg می‌دهد ⇒ HTML ی پخته‌شده در اولین بازدید بعد از
  استقرار می‌تواند `canonical`/`og:url` ی `http://localhost:3002` داشته باشد تا اولین بازتولید ISR.
  قدم استقرار: دو بار `curl -s https://<host>/ > /dev/null` و بعد
  `curl -s https://<host>/ | grep -o 'rel="canonical" href="[^"]*"'` و تأیید دامنهٔ درست.
  **راه‌حل ریشه‌ای (build-arg کردن این env ها) کار این بسته نیست** — production دست نمی‌خورد؛
  به‌عنوان «کار بعدی» نوشته شود.
- `IMPLEMENTATION_MAP.md`: دو خط زیر بخش مناسب — `app/(landing)/components/session/**` و
  `app/api/session/landing/route.ts`، تا کسی دوباره نسازدشان.
- هیچ فایل سورسی لمس نشود.

`test:` host
```bash
cd /home/tech01/projects/atlas-platform/.claude/worktrees/etb-m7
wc -l docs/core/auth/SESSION_AREA.md
grep -c "SESSION_AREA" docs/core/INDEX.md
grep -n "landing-session" docs/etebar/features/landing.md
```
`pass:` سند core وجود دارد و ≤ ۱۰۰ خط است؛ `INDEX.md` حداقل **۲** ارجاع به آن دارد؛
`landing.md` پیوند `../tasks/landing-session/PACK.md` را دارد؛ و
`git status --short` هیچ فایل خارج از پنج مسیر مالکیتی را نشان نمی‌دهد.
