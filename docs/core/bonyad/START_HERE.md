# شروع کار تیم بنیاد روی پلتفرم اطلس

> این سند برای کسانی است که می‌خواهند «سامانهٔ یکپارچهٔ بنیاد» (نام نهایی: بعداً) را روی
> پلتفرم اطلس بسازند و کدشان را در فورک بنیاد نگه دارند. هسته مشترک است و از دفتر می‌آید.
> همهٔ کارها با یک agent (Freebuff/Buffy) انجام می‌شود؛ پرامپت آماده در §۶ است.

## ۱. جای کد

| چه چیزی | کجا |
|---|---|
| پلتفرم (اپ‌ها + سرویس‌ها) | `https://git.bonyad-roshd.ir/bonyad-roshd/atlas-platform` — fork بنیاد |
| هستهٔ مشترک (`@atlas/*`) | `https://git.bonyad-roshd.ir/bonyad-roshd/atlas-core` — همان‌جا به‌صورت submodule روی `packages/core` |
| مرجع اصلی هسته | مخزن دفتر (`atlas-programming/atlas-core`) — تغییر هسته از راه PR به آن وارد می‌شود |
| مستندات | `docs/` همین مخزن + `docs/core/playbook/` برای ساخت اپ جدید |

دسترسی: اعضای تیم `atlas-dev` روی هر دو مخزن **write** دارند. `main` محافظت‌شده است و
**push مستقیم ندارد**؛ هر نفر روی شاخهٔ خودش کار می‌کند و PR می‌دهد.

## ۲. نصب و بالا آmacen (یک‌بار)

```bash
git clone --recurse-submodules https://git.bonyad-roshd.ir/bonyad-roshd/atlas-platform.git
cd atlas-platform
pnpm install                    # Node ≥ 22 ، pnpm 11
pnpm --filter @atlas/database db:generate:all
```

اگر شبکه‌تان npmjs را نمی‌دهد، `.npmrc` بسازید با `registry=http://<آینهٔ داخلی>/…` یا از
`--registry` استفاده کنید. (روی runner بنیاد، آینه `https://hub.megan.ir/npm/` است.)

هدف این تیم یک اپ مشخص است: **`apps/bonyad-roshd`** (سامانهٔ یکپارچهٔ بنیاد)، ساخته‌شده از
`apps/mizban` (مرجع multi-tenant). اسکیمای Prisma در `packages/core/database/prisma/bonyad-roshd/`.
نام تجاری نهایی هنوز ثبت نشده است؛ در کد شناسهٔ `bonyad-roshd` ثابت می‌ماند.

ساختار را از `AGENTS.md` بخوانید — خلاصهٔ سه قاعده‌ای که بیشترین خطا را می‌سازد:

1. **اسکیمای Prisma فقط در `packages/core/database/prisma/<app>/`** — کپی داخل اپ را ادیت نکنید.
   Prisma 7: بدون `url` در schema، URL در `prisma.config.<app>.ts`، Client با adapter `PrismaPg`.
2. **`vendor/metronic` را هرگز ادیت نکنید**؛ کد مشترک در `packages/core/*` می‌رود نه داخل یک اپ.
3. **ماژول hosting** را از `packages/core/*` استفاده کنید، نه کپی داخل اپ.

## ۳. جریان کار روزمره

```bash
git switch main && git pull                     # main همیشه سبز/هم‌گام
git switch -c feat/<login>/bonyad-roshd         # شاخهٔ اصلی این اپ
# ... کار ...
git push -u origin feat/<login>/bonyad-roshd    # ⇒ PR در گیتای بنیاد به main
```

- نام شاخه: `feat|fix|docs/<login>/<موضوع>` — هر شاخه مال یک نفر.
- Commit: `Conventional Commits`، مثل `feat(bonyad-roshd): …` (scope = اپ/پکیج).
- PR را کوچک بدهید.

## ۴. CI در بنیاد

- runner: کانتینر `act-runner-bonyad` روی VM `node1-ai-ubuntu`، label `forge`، سطح سازمان.
- روی هر push به `main` و `workflow_dispatch`، job ی `quality` اجرا می‌شود:
  Checkout → `pnpm install` → Prisma generate → typecheck → test → known-failures.
- **build/deploy عمداً خاموش است** تا دیمن `docker-ci` و رجیستری ی بنیاد آماده شود؛
  پس نبودن image در این مرحله خطا نیست.
- CI فقط روی `push` به `main` و `workflow_dispatch` اجرا می‌شود؛ روی شاخهٔ PR چکِ
  خودکار نمی‌بینی (خروجی محلی را در PR بگذار یا Actions → ci → Run workflow روی شاخه).
- وضعیت ران‌ها: `https://git.bonyad-roshd.ir/bonyad-roshd/atlas-platform/actions`

## ۵. تغییر در هسته

هسته دو سطح دارد: `packages/core` (submodule) در فورک بنیاد، و مرجع در دفتر.

1. تغییر را در فورکِ هستهٔ بنیاد روی شاخهٔ خودتان بزنید و PR بدهید.
2. برای برگرداندن به مرجع، از سمت دفتر (که `git.bonyad-roshd.ir` را می‌بیند):

```bash
git remote add bonyad https://git.bonyad-roshd.ir/bonyad-roshd/atlas-core.git
git fetch bonyad main
git switch -c sync/bonyad-<topic> bonyad/main
git push -u origin sync/bonyad-<topic>       # ⇒ PR در گیتای دفتر
```

3. بعد از ادغام، `main` دفتر به bonyad می‌رود و `gitlink` ی `packages/core` در پلتفرم به‌روز می‌شود
   (`git -C packages/core checkout <sha> && git add packages/core`).

جزئیات قرارداد: `docs/core/docker/CI.md` §«پایگاه‌ها» و `packages/core/README.md` §«اتصال اپ جدید».

## ۶. پرامپت آماده برای agent

> این را همان‌طور که هست به agent بدهید (فقط `<login>` را عوض کنید).
> هدف ثابت است: ساخت `apps/bonyad-roshd` (سامانهٔ یکپارچهٔ بنیاد). شناسهٔ اپ تغییر نمی‌کند.

```
من عضو تیم بنیاد هستم. کار من ساخت «سامانهٔ یکپارچهٔ بنیاد» است و شناسهٔ ثابت آن `bonyad-roshd` است.

قبل از هر کاری این‌ها را بخوان:
- AGENTS.md (قواعد مخزن)
- docs/core/bonyad/START_HERE.md (همین سند)
- اسناد/فنی/پلتفرم اطلس/1405-09-16-پلن-سامانه-یکپارچه-بنیاد.md (پلن بنیاد)
- docs/core/docker/CI.md برای رفتار CI

محیط (روی ماشین آماده‌شده از قبل هست — دوباره کلون نکن):
- مخزن: ~/projects/atlas-platform روی شاخهٔ main، با submodule در packages/core؛ ایمپورت‌ها همان @atlas/*
- pnpm 11 در ~/.npm-global/bin است؛ اگر «pnpm: command not found» دیدی: export PATH="$HOME/.npm-global/bin:$PATH"
- آینهٔ npm در ~/.npmrc تنظیم شده (https://hub.megan.ir/npm/)، پس pnpm install بدون فلگ کار می‌کند. Node 22.
- ریموت origin با SSH بنیاد است (192.168.254.70:2222). از بیرون LAN این پورت بسته است؛
  آن‌جا باید کلیدت روی حساب گیتایت ثبت شود یا با https و توکن شخصی کار کنی.
- main محافظت‌شده است؛ هرگز روی main کامیت/پوش نکن.
- packages/core فقط خواندنی/قفل‌شده است؛ تغییر در هسته را اول به من بگو.

کاری که می‌خواهم — به ترتیب:
۰) هم‌گام‌سازی و آماده‌سازی (یک‌بار):
   git switch main && git pull && git submodule update --init --recursive
   pnpm install --frozen-lockfile
   pnpm --filter @atlas/database db:generate:all
   (بدون این خط آخر typecheck با «cannot find module @prisma/*-client» می‌شکند.)
۱) شاخه: git switch -c feat/<login>/bonyad-roshd
۲) اپ `apps/bonyad-roshd` را بساز: از `apps/mizban` کپی کن (مرجع multi-tenant)، سپس
   - نام/شناسهٔ اپ: `bonyad-roshd` (پکیج `@atlas/bonyad-roshd`)
   - ماژول hosting را از packages/core/* استفاده کن؛ vendor/metronic را ادیت نکن
   - اسکیمای Prisma را در packages/core/database/prisma/bonyad-roshd/ بساز
     (Client با adapter PrismaPg) و prisma.config.bonyad-roshd.ts را در packages/core/database/ اضافه کن
   - db:generate:bonyad-roshd را به db:generate:all در packages/core/database/package.json اضافه کن
   - نام تجاری نهایی هنوز ثبت نشده؛ در کد شناسهٔ bonyad-roshd ثابت بماند، نام فقط در UI/تنظیمات.
   از صفر تایپ نکن — از apps/mizban کپی کن.
۳) پلن کوتاه را در docs/bonyad-roshd/PLAN.md بنویس (اسکیمای قابل کپی، تصمیم‌های تثبیت‌شده،
   تله‌ها) و همان را در PR اول بیاور؛ بعد کد بقیه را پیش ببر.
۴) در پایان:
   - pnpm typecheck  (~۵ دقیقه؛ امروز ۴۳/۴۳ سبز است، پس هر خطای جدید مال تغییر خودت است)
   - pnpm --filter @atlas/bonyad-roshd build
   - git push -u origin feat/<login>/bonyad-roshd
   - متن PR را چاپ کن (چه/چرا/چطور تست شد). من خودم PR را در گیتا باز می‌کنم.

توجه: CI بنیاد فقط روی push به main و workflow_dispatch اجرا می‌شود، پس روی شاخهٔ من
چکِ خودکار نمی‌بینی؛ خروجی محلی را در متن PR بگذار. (اگر خواستی: Actions → ci → Run workflow روی شاخه.)
وضعیت CI فعلی: build/deploy عمداً خاموش است؛ نبودن image خطا نیست.

قواعد سخت: به main پوش نکن؛ .gitea/workflows و infra را بدون هماهنگی دست نزن؛
vendor/metronic را ادیت نکن؛ .env و کلیدها را کامیت نکن؛ اگر تغییر در هسته لازم شد،
اول به من بگو — مسیر PR هسته جداست و از دفتر ادغام می‌شود.
```

## ۷. نکته‌های عملیاتی

- «نام سامانه» قطعی نشده؛ در کد از شناسهٔ موقت استفاده کنید (مثل `apps/bonyad-portal`) و نام
  تجاری را فقط در متن UI بگذارید تا تغییرش یک‌جا باشد.
- هر PR فقط یک هدف؛ تغییر `package.json` یا `pnpm-lock.yaml` را در PR جدا بدهید تا تداخل کم شود.
- اگر CI روی شاخه‌تان قرمز شد و علتش زیرساخت بود (نه کد)، در PR بنویسید «منتظر زیرساخت» و
  merge نکنید تا سبز شود.
```

I accidentally typed "بالا آmacen" (typo) in §2 header. Fix that typo: " بالا آمدن". Let me correct with str_replace.<|end|><|start|>Assistant to=bash<|channel|>analysis <|constrain|>xml<|message|><rfl:parameter name="command">
cd /tmp/bonyad-wt && sed -i 's/## ۲. نصب و بالا آmacen (یک‌بار)/## ۲. نصب و بالا آمدن (یک‌بار)/' docs/core/bonyad/START_HERE.md && grep -n "بالا آ" docs/core/bonyad/START_HERE.md