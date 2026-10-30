## کارت ۰۲ — `/` دیگر redirect نمی‌کند و کش‌پذیر می‌شود

`agent:` impl-build · `commit:` `feat(etebar):`
`paths:`
- `apps/etebar/app/(landing)/page.tsx`

`copy:` مبدأ ندارد — حذف است. الگوی تصمیم از `apps/etebar/app/sitemap.ts:5` و
`apps/etebar/app/robots.ts:11-16` می‌آید: آن دو **عمداً** `force-dynamic` ماندند چون
`siteUrl` از env زمان اجرا می‌آید. این کارت همان استدلال را با ISR حل می‌کند.

`spec:` `PACK.md` §۲ بند ۷ · §۴ ردیف آخر (env در زمان build)

`must:`
- خطوط ۴۶-۴۹ (`getServerSession` + `if (session?.user) redirect('/dashboard')`) و ایمپورت‌های
  بی‌مصرف‌شدهٔ خطوط ۶-۸ (`redirect`، `getServerSession`، `authOptions`) حذف شوند.
  `export default async function LandingPage()` می‌تواند `async` بماند.
- کامنت خطوط ۲-۳ («رفتار کاربر واردشده → داشبورد این‌جا حفظ شده») دیگر دروغ است — با دو خط
  عوض شود: `/` برای همه لندینگ است، و دو جایگاه نشست جزیرهٔ کلاینتی‌اند (اشاره به `PACK.md`).
- `export const revalidate = 300` اضافه شود، با یک کامنت **چهار خطی** که چرا ISR و نه static خالص:
  `config/landing.ts` چهار env می‌خواند، `docker/prod/Dockerfile` آن‌ها را build-arg نمی‌دهد، پس
  static خالص `siteUrl = http://localhost:3002` را برای همیشه در HTML می‌پزد؛ ISR بعد از اولین
  بازتولید در کانتینر، مقدار زمان اجرا را می‌گیرد.
- **هیچ `cookies()`/`headers()`/`getServerSession` در این درخت باقی نماند.** سنجیده: امروز تنها
  تطابق در کل `(landing)/**` همین فایل است.
- `proxy.ts` لمس نشود (امروز هیچ شرطی روی `/` ندارد — سنجیده).
- `sitemap.ts` و `robots.ts` لمس نشوند؛ `force-dynamic` بودنشان درست است و این کارت عوضش نمی‌کند.

`test:` host
```bash
cd /home/tech01/projects/atlas-platform/.claude/worktrees/etb-m7
pnpm --filter @atlas/etebar typecheck
pnpm --filter @atlas/etebar build 2>&1 | tee /tmp/etb-build.log | grep -E "^[^ ]*[●○ƒ] +/$|Route \(app\)"
grep -E "[●○ƒ] +/ " /tmp/etb-build.log
```
`pass:` ردیف `/` در خروجی `next build` با **`○`** یا **`●`** علامت خورده باشد، **نه `ƒ`**؛
typecheck صفر خطا. (اگر build به دلیل بی‌ربطی شکست — مثلاً Prisma client — اول
`pnpm --filter @atlas/database db:generate:etebar` بزن و در گزارش بنویس.)
