# بررسی ارتقا به TypeScript 7 (Native/Go-based Compiler)

## وضعیت: 🔲 متوقف — منتظر پشتیبانی اکوسیستم

این سند نتیجه‌ی یک spike کوتاه (۲۰۲۶-۰۷-۱۰، همون worktree که Prisma 7 + Next 16.2.10 توش انجام شد: `.claude/worktrees/agent-a9403a985a0b8c3c1`) روی ارتقای `typescript` به آخرین نسخه است. **در نهایت به‌طور کامل revert شد** — این سند فقط برای این است که تلاش بعدی از صفر شروع نشود.

## چرا امتحان شد

بعد از موفقیت ارتقای Prisma 7 + Next 16.2.10، کاربر پرسید که آیا ارتقای `typescript` هم ممکن است. تست روی `apps/mizban` (تنها اپ، بدون تغییر بقیه‌ی مونوریپو) انجام شد.

## یافته‌ی اصلی: این یک bump معمولی نیست

```
npm view typescript version → 7.0.2
```

برخلاف Prisma 6→7 (که فقط یک major معمولی با چند breaking change بود)، TypeScript 7 یک **بازنویسی کامل کامپایلر به یک باینری native (بر پایه‌ی Go)** است، نه یک ارتقای incremental روی همون کامپایلر JS.

- پکیج `typescript` روی npm الان فقط یک **launcher نازک** است.
- Compiler API کلاسیک (`ts.createProgram`, `ts.transpileModule`, language service، watch programs) **کاملاً حذف شده**.
- کامپایل واقعی داخل یک باینری native جدا (`@typescript/typescript-linux-x64` و معادل‌های پلتفرم‌های دیگر) اتفاق می‌افتد.

## نتیجه‌ی تست روی mizban

| ابزار | نتیجه |
|---|---|
| `tsc --noEmit` (مستقیم) | ✅ کار می‌کند، ۰ خطا |
| `next build` (16.2.10) | ❌ **crash** — typecheck داخلی Next به Compiler API کلاسیک وابسته است |
| `eslint` | ❌ **crash** — `@typescript-eslint/typescript-estree` هم به همون API کلاسیک وابسته است |

### راه‌حل‌های موقت که رد شدند
- `typescript: { ignoreBuildErrors: true }` در `next.config.ts` — کار می‌کرد ولی کل typecheck داخلی Next رو غیرفعال می‌کرد؛ قابل‌قبول نبود، اعمال نشد.

### همه چیز به‌طور کامل revert شد
`apps/mizban/package.json`, `apps/mizban/next.config.ts`, `packages/core/{database,auth,ui}/package.json`, `pnpm-lock.yaml` — همه به نسخه‌ی اصلی (`typescript@5.9.3`) برگشتند. worktree فقط شامل دیف Prisma7/Next16.2.10 مربوط به mizban باقی موند (که بعداً به‌عنوان بخشی از رول‌اوت کامل merge شد).

## شرط شروع دوباره

**این تلاش نباید دوباره امتحان بشه تا وقتی:**
1. Next.js به‌صراحت از native/Go compiler پشتیبانی اعلام کنه (باید release notes رو چک کرد — دنبال عبارت‌هایی مثل "native compiler" یا "TypeScript 7 support" باشید)، **و**
2. `typescript-eslint`/`@typescript-eslint/typescript-estree` هم پشتیبانی مشابه اعلام کنه.

هر دو باید همزمان صادق باشن — فقط یکی کافی نیست (اگه فقط Next پشتیبانی کنه ولی eslint نه، لینت کل پلتفرم می‌شکنه، و برعکس).

## رابطه با ارتقای Prisma 7 / Next

این یک ابتکار **کاملاً جدا** از رول‌اوت Prisma 7 + Next 16.2.10 است (به `AGENTS.md` → «Prisma 7 conventions» مراجعه کنید) — نباید با اون یکی bundle بشه. سیاست نسخه‌ی `"*"` که برای `prisma`/`next`/`@prisma/*`/`eslint-config-next` اعمال شد **شامل `typescript` نمی‌شه** — نسخه‌ی `typescript` در تمام package.json ها عمداً pin شده باقی مونده (`5.9.3`) تا این مسدودیت حل بشه.

## مرجع

- خود این spike commit نشد؛ فقط در حافظه‌ی session مستند بود. این فایل اولین رکورد دائمی آن است.
- برای جزئیات محیطی worktree مشابه (node_modules واقعی به‌جای symlink، و غیره) به `docs/core/history/migration/UI_CONSOLIDATION_PLAN.md` مراجعه کنید — همون worktree بین چند ابتکار به اشتراک گذاشته شده بود.
