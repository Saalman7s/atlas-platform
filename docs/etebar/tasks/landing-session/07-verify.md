## کارت ۰۷ — بازبینی یکجای کل بسته روی build ی واقعی (تنها کارت مرورگری)

`agent:` impl-verify · `commit:` `docs(etebar):` برای گزارش · `test(etebar):` برای درایور
`paths:`
- `docs/etebar/tasks/landing-session/07-VERIFY-RESULT.md` (تازه)
- `apps/etebar/scripts/landing-session/**` (تازه — درایور مرورگر؛ از کارت ۰۴ به این‌جا منتقل شد)

> 🔴 **قاعدهٔ مرورگر (سعید، ۱۴۰۵/۰۸/۰۹):** هیچ کارت دیگری در این بسته مرورگر نمی‌زند. همهٔ
> سنجش زنده این‌جاست. پس این کارت هم **درایور را می‌نویسد** و هم اجرا می‌کند — برخلاف نسخهٔ
> قبلی که فقط درایور کارت ۰۴ را اجرا می‌کرد.

`copy:`
- کلاس `Client` و تابع `check(id,label,ok,detail)`: `apps/etebar/scripts/e2e-phase-a/lib.mjs`
  (خطوط ۲۴-۶۹، `signIn` در ۵۵، و `check` در ۷۱-۷۵) — ورود برنامه‌ای و چاپ ردیف‌ها از همان،
  بازنویسی نشود.
- شکل گزارش: `apps/etebar/scripts/e2e-phase-a/README.md` (جدول ردیف/وضعیت/شاهد).
- راه‌اندازی مرورگر: `PACK.md` §۶ — عیناً همان `createRequire` و مسیر مطلق
  `playwright-core@1.49.0` و `channel: 'chrome'`. `await import` کار **نمی‌کند** (آزموده شد).
  **MCP مرورگر ممنوع** — مشترک است.

`spec:` `PACK.md` §۹ (شش سناریو + چهار شاهد) · §۷ (قرارداد) · §۱۰ (تصمیم‌های سعید)

`must:`
- **هیچ فایل سورسی ادیت نشود** (فقط دو مسیر مالکیتی بالا). اگر چیزی شکست، در گزارش بنویس و در
  جدول `PACK.md` ردیف کارت مربوط را `❌` نکن — مدیر این کار را می‌کند.
- اجرا روی build ی production، نه dev — ISR فقط آن‌جا رفتار واقعی دارد:
  ```bash
  cd /home/tech01/projects/atlas-platform/.claude/worktrees/etb-m7
  pnpm --filter @atlas/etebar build 2>&1 | tee /tmp/etb-verify-build.log
  cd apps/etebar && PORT=4110 ETEBAR_KYC_PROVIDER=mock ./node_modules/.bin/next start &
  ```
  پورت **۴۱۱۰** آزاد است (سنجیده). ⚠️ پورت **۴۱۰۱ را لمس نکن** — dev ی bazaar است. ۴۱۰۰ هم
  ممکن است dev ی یک agent دیگر باشد؛ این کارت روی ۴۱۱۰ است.
- `scripts/landing-session/check.mjs` شش سناریوی `PACK.md` §۹ بند ۲ را با `check(...)` چاپ کند و
  با کد خروج غیرصفر در صورت شکست خارج شود. `BASE` را از env بگیرد (پیش‌فرض `http://localhost:4110`).
- فیکسچرها — **با SQL پیدا کن، با توصیف نام نبر** (`PROMPTS.md` §۵):
  ```sql
  -- عضو با سهم (سناریو ب):
  select u.phone from "User" u join "Personnel" p on p.mobile=u.phone join "Share" s on s."personnelId"=p.id
   where u.password is not null and p."deletedAt" is null and s.quantity > 0 limit 5;
  -- عضو با ۰ سهم (سناریو پ) — یا بی رکورد Share، یا quantity = 0:
  select u.phone from "User" u join "Personnel" p on p.mobile=u.phone
   left join "Share" s on s."personnelId"=p.id
   where u.password is not null and p."deletedAt" is null and coalesce(s.quantity,0) = 0 limit 5;
  -- مدیر بی Personnel (سناریو ث):
  select u.email from "User" u where u.password is not null and u.role <> 'PERSONNEL'
   and not exists (select 1 from "Personnel" p where p."deletedAt" is null and (p.mobile=u.phone or p.email=u.email)) limit 5;
  ```
  صفر ردیف ⇒ یک `User`/`Share` ی موقت برای تست بساز و **در گزارش بنویس**؛ سورس اپ را برای
  ساختن فیکسچر عوض نکن.
- **سناریو ت (دوره‌ی بسته)** با دو `update` روی `SystemSetting` ساخته می‌شود و مقدار اولیه در
  پایان **برگردانده** می‌شود (قبلش مقدار فعلی را بخوان و در گزارش نقل کن):
  ```bash
  docker exec atlas-postgres-dev psql -U atlas -d etebar_db -Atc \
    "select key,value from \"SystemSetting\" where key in ('enrollment.closePurchase','enrollment.deadlineDate')"
  # ... تست ... و بعد برگرداندن همان دو مقدار
  ```
  ⚠️ این دو کلید روی dev مشترک‌اند؛ اگر agent دیگری هم‌زمان روی ۴۱۰۰ کار می‌کند، در گزارش
  بنویس که در چه بازه‌ای عوضشان کردی.
- چهار شاهد اضافه (بی مرورگر، ولی روی همان `next start`):
  ۱. ردیف `/` در `/tmp/etb-verify-build.log` با `○` یا `●` — متن دقیق ردیف را در گزارش نقل کن.
  ۲. دو بار `curl -sI http://localhost:4110/` و مقایسهٔ هدر `x-nextjs-cache` / `age` — HTML ی
     لندینگ باید از کش بیاید نه از رندر هر درخواست. نبودن هدر «شکست» نیست، یک مشاهده است.
  ۳. `curl -s http://localhost:4110/ | grep -c 'data-atlas-session-slot'` ⇒ باید **۶** باشد.
  ۴. `curl -s http://localhost:4110/ | grep -o 'atlas_signed_in'` ⇒ حداقل یک تطابق، و **هیچ**
     نام یا شمارهٔ شخصی در HTML ی مهمان نیست.
- خاموش‌کردن `next start` در پایان (`kill %1`) و نوشتنش در گزارش.
- ⚠️ ردیفی که پیش‌شرطش وجود ندارد (مثلاً فیکسچر «مدیر بی `Personnel`» پیدا نشد) **`❌` نیست** —
  «پیش‌شرط موجود نیست» است (`IMPLEMENTATION_MANAGEMENT.md` §۴-۶ب).

`test:` host — همان دستورهای بالا، به‌علاوه:
```bash
BASE=http://localhost:4110 node apps/etebar/scripts/landing-session/check.mjs
```

`pass:` فایل `07-VERIFY-RESULT.md` وجود دارد و برای **هر ده** ردیف (شش سناریوی §۹ بند ۲ + چهار
شاهد بالا) یک وضعیت و یک شاهدِ نقل‌شده (عدد، رشته یا کد خروج) دارد؛ شرط‌های ۱ و ۳ و ۴ ی §۹
(`/` ایستا/ISR · typecheck صفر · صفر متن منفی در سناریو ت) سبزند؛ و دو کلید `enrollment.*` به
مقدار اولیه برگشته‌اند (با یک `select` ی پایانی در گزارش).
