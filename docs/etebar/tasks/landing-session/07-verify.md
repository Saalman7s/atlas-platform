## کارت ۰۷ — بازبینی مستقل چهار شرط سعید روی build ی واقعی

`agent:` impl-verify · `commit:` `docs(etebar):`
`paths:`
- `docs/etebar/tasks/landing-session/07-VERIFY-RESULT.md` (تازه — تنها خروجی این کارت)

`copy:` درایور از کارت ۰۴ (`apps/etebar/scripts/landing-session/check.mjs`) — **دوباره نوشته
نمی‌شود**، همان اجرا می‌شود، این بار روی `next start` نه `next dev`.
شکل گزارش: `scripts/e2e-phase-a/README.md` (جدول ردیف/وضعیت/شاهد).

`spec:` `PACK.md` §۹ (شرط‌های پذیرش کل بسته)

`must:`
- **هیچ فایل سورسی ادیت نشود.** اگر چیزی شکست، در گزارش بنویس و در جدول `PACK.md` ردیف کارت
  مربوط را `❌` نکن — مدیر این کار را می‌کند.
- اجرا روی build ی production، نه dev — ISR فقط آن‌جا رفتار واقعی دارد:
  ```bash
  cd /home/tech01/projects/atlas-platform/.claude/worktrees/etb-m7
  pnpm --filter @atlas/etebar build 2>&1 | tee /tmp/etb-verify-build.log
  cd apps/etebar && PORT=4110 ./node_modules/.bin/next start &
  ```
  پورت **۴۱۱۰** آزاد است (سنجیده). پورت ۴۱۰۱ را لمس نکن — dev ی bazaar است.
- `BASE=http://localhost:4110 node apps/etebar/scripts/landing-session/check.mjs`.
- چهار شاهد اضافه که کارت ۰۴ نمی‌دهد و این کارت باید بگیرد:
  ۱. ردیف `/` در `/tmp/etb-verify-build.log` با `○` یا `●` — متن دقیق ردیف را در گزارش نقل کن.
  ۲. دو بار `curl -sI http://localhost:4110/` و مقایسهٔ هدر `x-nextjs-cache` / `age` — HTML ی
     لندینگ باید از کش بیاید نه از رندر هر درخواست. اگر این هدر نبود، همان را گزارش کن
     (نبودنش «شکست» نیست، یک مشاهده است).
  ۳. `curl -s http://localhost:4110/ | grep -c 'data-atlas-session-slot'` ⇒ باید **۶** باشد
     (سه جزیره × دو اسلات) — یعنی هر دو نسخهٔ markup در HTML ی ایستا هست.
  ۴. `curl -s http://localhost:4110/ | grep -o 'atlas_signed_in'` ⇒ حداقل یک تطابق
     (اسکریپت بوت در HTML هست) و **هیچ** نام یا شمارهٔ شخصی در HTML ی مهمان نیست.
- خاموش‌کردن `next start` در پایان (`kill %1`) و نوشتنش در گزارش.
- ⚠️ ردیفی که پیش‌شرطش وجود ندارد (مثلاً فیکسچر «مدیر بی `Personnel`» پیدا نشد) **`❌` نیست** —
  «پیش‌شرط موجود نیست» است (`IMPLEMENTATION_MANAGEMENT.md` §۴-۶ب).

`test:` host — همان دستورهای بالا.

`pass:` فایل `07-VERIFY-RESULT.md` وجود دارد و برای **هر هشت** ردیف (چهار سناریوی §۹ + چهار شاهد
بالا) یک وضعیت و یک شاهدِ نقل‌شده (عدد، رشته یا کد خروج) دارد؛ و حداقل شرط ۱ و شرط ۳ ی §۹
(`/` ایستا/ISR، و typecheck صفر) سبزند.
