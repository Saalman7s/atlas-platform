## ETB-03 — پکیج `@atlas/landing` از لندینگ etebar (اولین پکیج لایه‌ی features)
`agent:` impl-build · `commit:` `feat(landing):` · موج ۱
`paths:` `packages/features/landing/**` (تازه) · `pnpm-workspace.yaml` (یک خط) · `pnpm-lock.yaml` · `apps/etebar/app/(landing)/**` · `apps/etebar/config/landing.ts` · `apps/etebar/{package.json,next.config.ts,tsconfig.json}`
`spec:` `docs/core/architecture/FEATURE_PACKAGES.md` §۲–§۶ (آناتومی و «پکیج تمام شد») · `../../MODULES.md` §ب ردیف لندینگ · `docs/etebar/features/landing.md`

سنجیده (۱۴۰۵/۰۸/۲۵): `packages/features/` وجود ندارد و در `pnpm-workspace.yaml` نیست. لندینگ etebar = `app/(landing)/{layout,page}.tsx` + `components/` (۱۸ فایل + `session/` + `_archive/`) + `hero.module.css`؛ همه‌ی متن از `config/landing.ts` (۸۶۴ خط، `getLandingContent()` + `landingPalette`)؛ render هیچ DB نمی‌خواند؛ دو جزیره‌ی کلاینتی نشست (`components/session/*`) از `app/api/session/landing/route.ts` می‌خوانند.

`must:`
- `'packages/features/*'` به `pnpm-workspace.yaml` اضافه شود؛ `pnpm install` **روی میزبان** (نه داخل کانتینر).
- پکیج طبق FEATURE_PACKAGES §۲: `src/core/` تایپ `LandingContent` (بی React)؛ `components/` بخش‌های **عمومی** (header، hero، steps، about، achievements، roadmap، principles، faq، cta، footer، mobile-menu، primitives، icons)؛ `stability: "experimental"` (مصرف‌کننده‌ی دوم نامزد: aatilis-panel/یوزیفای).
- **بخش‌های ویژه‌ی دامنه پکیج نمی‌شوند، slot می‌شوند:** `shares.tsx`، `coop-mark.tsx` و `components/session/*` در اپ می‌مانند و از راه `slots` (مثلاً `afterHero`، `headerEnd`، `heroActions`) به صفحه تزریق می‌شوند — پکیج لندینگ هیچ مفهومی از سهام، اعتبار یا نشست etebar ندارد.
- پالت: پکیج متغیرهای `--lk-*` را از پراپ `palette` می‌گیرد؛ مقدار تعاونی گاز در `config/landing.ts` اپ می‌ماند.
- `config/landing.ts` فقط محتوا و پالت بماند و تایپ را از `@atlas/landing/core` بگیرد. قواعد سربرگ آن فایل (بی رشته‌ی هاردکد، `draft`/`soon`، env) عیناً حفظ شود.
- `app/(landing)/page.tsx` و `layout.tsx` فقط چیدن پکیج + slotها + `generateMetadata` + `revalidate = 300`.
- `_archive/` جابه‌جا نمی‌شود.
- `gallery/page.tsx` با محتوای ساختگی (FEATURE_PACKAGES §۲)؛ mount فقط در dev ی etebar.
- بی تغییر بصری: رفتار و markup ی صفحه با قبل یکی باشد.

`test:`
```bash
cd /home/saeed/projects/atlas-platform/packages/features/landing && ../../../node_modules/.bin/tsc --noEmit -p . ; echo "pkg=$?"
cd /home/saeed/projects/atlas-platform/apps/etebar && ../../node_modules/.bin/tsc --noEmit; echo "etebar=$?"
cd /home/saeed/projects/atlas-platform && git grep -l "HeroSection\|StepsSection\|FaqSection" -- apps/etebar ':!apps/etebar/app/(landing)/page.tsx' ':!apps/etebar/app/(landing)/components/_archive'   # باید خالی
git grep -n "shares\|credit\|etebar" -- packages/features/landing/src   # باید خالی
```
پاس = دو tsc صفر، دو grep خالی. مقایسه‌ی بصری لندینگ قبل/بعد در تست موج ۱ (`impl-tester`، تصویر `/` در دسکتاپ و موبایل).

`outcome:` ≤۶ خط: فهرست slotها، آنچه در اپ ماند و چرا، خروجی tsc.
