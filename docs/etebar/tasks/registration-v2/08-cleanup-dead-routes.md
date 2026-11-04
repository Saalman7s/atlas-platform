## کارت ۰۸ — حذف route های مردهٔ ثبت‌نام

`agent:` impl-chore · `commit:` `refactor(etebar):`
`paths:`
- `apps/etebar/app/api/auth/personnel/retired/` (حذف کل پوشه: `create/route.ts` و `register/route.ts`)
- `apps/etebar/app/api/auth/register/route.ts` (حذف)
- `apps/etebar/app/(auth)/register/actions.ts` (حذف — `registerAction` ی مرده، بی مصرف‌کننده؛ یافته‌ی ممیزی ۰۰ ردیف ۲۱)
- `apps/etebar/lib/validations/auth.ts` (فقط حذف `registerSchema` و تایپش)

> این کارت **فقط حذف** است. هیچ فایلی ساخته یا بازنویسی نمی‌شود، هیچ متنی نوشته نمی‌شود.

`spec:` `docs/etebar/tasks/registration-v2/00-AUDIT-RESULT.md` ردیف‌های ۷–۱۱

`must:`
- پوشهٔ `apps/etebar/app/api/auth/personnel/retired/` با هر دو route حذف شود. منطق ساخت رکوردش قبلاً
  در کارت ۰۶ به `app/api/auth/personnel/verify/route.ts` منتقل شده — **قبل از حذف تأیید کن** که
  کارت ۰۶ بسته شده است (`PACK.md` جدول مالکیت، ردیف ۰۶ باید `✅` باشد). نبود ⇒ کارت را انجام نده و
  همین را گزارش کن.
- `apps/etebar/app/api/auth/register/route.ts` حذف شود. صفحه‌اش
  (`apps/etebar/app/(auth)/register/page.tsx`) از قبل فقط `redirect('/login')` است و **دست نمی‌خورد**.
- در `apps/etebar/lib/validations/auth.ts` فقط `registerSchema` (خط ۱۱-۴۹) و
  `export type RegisterInput` (خط ۵۲) حذف شوند. `loginSchema`، `export { validateNationalCode }` و
  `export type LoginInput` **می‌مانند** — `validateNationalCode` از همین فایل در
  `lib/validations/personnel-auth.ts:2` ایمپورت می‌شود.
- `apps/etebar/lib/validations/personnel-auth.ts` **مال تو نیست** — schema های `retiredPersonnel*` را
  کارت ۰۲ از آن حذف کرده است. اگر هنوز آن‌جا هستند، خودت حذفشان نکن و در گزارش بنویس.
- قواعد مخزنی که این کارت لازم دارد (چون `AGENTS.md` روی تو بار نمی‌شود):
  - هرگز `git add -A` یا `git add .` — همیشه مسیر صریح، و `git status` قبل از کامیت.
  - کامیت فقط روی شاخهٔ جاری `etebar/etb-m7` در همین worktree
    (`/home/tech01/projects/atlas-platform/.claude/worktrees/etb-m7`). `git -C` به جای دیگر نه.
  - دستورها از ریشهٔ همان worktree، با `pnpm`.
  - هیچ فایل `.env*`، هیچ چیزی زیر `docker-compose.prod.yml`.

`test:` host
```bash
cd /home/tech01/projects/atlas-platform/.claude/worktrees/etb-m7
ls apps/etebar/app/api/auth/personnel/retired apps/etebar/app/api/auth/register 2>&1 | grep -c 'No such file'
grep -rn "registerSchema\|RegisterInput\|retired/create\|retired/register" apps/etebar --include=*.ts --include=*.tsx | grep -v node_modules | wc -l
pnpm --filter @atlas/etebar typecheck
pnpm --filter @atlas/etebar lint
```

`pass:` دستور اول `2` می‌دهد؛ دستور دوم `0`؛ `typecheck` و `lint` هر دو با صفر خطا تمام می‌شوند.
