# کارت ۲۰ — نتایج اجرا

**وضعیت: done.**

## یافته‌ها — گام ۱ (survey)

سه عدد `100000`/`5000`/`10000` از چهار جا می‌آمدند، سه‌ی اولشان هنوز تومانیِ قدیمی:

- `packages/core/database/prisma/bazaar/schema.prisma:203-205` (و کپی یکسانش
  `apps/bazaar/prisma/schema.prisma:203-205`) — `Organization.pricingThreshold/
  pricingStepBelow/pricingStepAtOrAbove` با `@default(100000)/@default(5000)/
  @default(10000)` — **قدیمی/نادرست.**
- `apps/bazaar/app/(protected)/settings/page.tsx:80-82` (`defaultValues` فرم) و
  `:150-152` (`parseInt(... || '100000' …)` در `onSubmit`) — همان سه عدد تومانی،
  هم در حالت «قبل از رسیدن سرور» هم در fallback ذخیره — **قدیمی/نادرست.**
- `apps/bazaar/lib/store-settings.ts:143-146` (`DEFAULT_STORE_SETTINGS.pricingThreshold`
  و دو همسایه‌اش) — این سه از `DEFAULT_SELL_PRICING_SETTINGS` مشتق می‌شوند
  (`pricingThreshold: DEFAULT_SELL_PRICING_SETTINGS.threshold` …) — **از قبل درست
  و به‌روز**؛ چیزی برای تغییر در این فایل نبود.
- `apps/bazaar/lib/pricing/pricing-settings.ts:39-44` (`DEFAULT_SELL_PRICING_SETTINGS`،
  که `compute-sell-price.ts` از همان‌جا import می‌کند، خودش ثابتی تعریف نمی‌کند) —
  مقدار **۱٬۰۰۰٬۰۰۰ / ۵۰٬۰۰۰ / ۱۰۰٬۰۰۰** — کارت ۱۵ این را از قبل درست کرده بود؛
  همین مقدار منبع حقیقتی بود که بقیه باید با آن هم‌تراز شوند (گام ۲ کارت، تأیید شد —
  بدون نیاز به توقف/پرسش از ۰۴).

## تغییرات

- **schema (دو کپی، یکسان):** `@default` سه ستون `Organization`:
  `100000→1000000`، `5000→50000`، `10000→100000`. `Category` همان سه ستون
  nullable است و از ابتدا `@default` نداشت — دست‌نخورده ماند.
- **migration تازه:** `packages/core/database/prisma/bazaar/migrations/
  20261103000000_rial_pricing_rule_defaults/migration.sql` — فقط سه
  `ALTER COLUMN … SET DEFAULT`، بدون `UPDATE` (کارت ۰۲ قبلاً مقدار ردیف‌های
  موجود را ×۱۰ کرده).
- **`apps/bazaar/app/(protected)/settings/page.tsx`:**
  - لیبل‌ها: `آستانه (تومان)` → `آستانه ({unitLabel})`، و همین برای دو لیبل پلهٔ
    گرد کردن — `unitLabel` از `useMoney()`.
  - سه فیلد `pricingThreshold`/`pricingStepBelow`/`pricingStepAtOrAbove` در
    `FormValues` از `string` به `number | null` تبدیل شدند (ریال خام، نه رشتهٔ
    HTML number input) و از `register(...)` به `Controller` + الگوی دقیق کارت
    ۰۳b/۱۰ تبدیل شدند: `value={moneyInputValue(field.value)}` +
    `onChange={(e) => field.onChange(parseMoneyInput(e.target.value))}` +
    `rialEquivalentHint(field.value)` زیر فیلد.
  - `defaultValues` و fallback ذخیره (`onSubmit`) هم‌تراز با
    `DEFAULT_SELL_PRICING_SETTINGS`: `1_000_000`/`50_000`/`100_000`. fallback با
    `??` نوشته شد نه `||`، چون این سه فیلد حالا `number | null`اند و `||` عدد
    معتبر `۰` را هم با پیش‌فرض عوض می‌کرد (رفتار قبلی با رشته‌ها تصادفاً درست
    بود، ولی `??` درست‌تر و مقاوم‌تر است).
  - `pricingMarkupPercent` (درصد، نه پول) دست‌نخورده ماند — در دامنهٔ کارت نبود.

## Acceptance

```bash
cd apps/bazaar && npx tsc --noEmit
  → فقط lib/sponsor/import-roster.ts(21) — خطای پیشینی مجاز، صفر خطای تازه

grep -n "تومان" "apps/bazaar/app/(protected)/settings/page.tsx"
  → فقط کامنت‌ها و بخش «نمایش تومان به‌جای ریال» (موضوع کارت ۰۴، نه این کارت) —
    هیچ لیبلی روی سه فیلد قاعدهٔ قیمت فروش «تومان» نمی‌گوید
```

```
docker exec atlas-postgres-dev psql -U atlas -d bazaar_rial_verify -c '\d "Organization"'
  pricingThreshold      | numeric(20,0) | not null | 1000000
  pricingStepBelow      | numeric(20,0) | not null | 50000
  pricingStepAtOrAbove  | numeric(20,0) | not null | 100000
```

migration با `prisma migrate deploy --config prisma.config.bazaar.ts` روی
`BAZAAR_DATABASE_URL=postgresql://atlas:atlas@localhost:15432/bazaar_rial_verify`
اجرا شد؛ تنها DB لمس‌شده همین بود. برای رسیدن به سر migration chain، یک migration
دیگرِ **از قبل کامیت‌شده** (`20261101000100_rial_convert_amounts`، کارت ۰۲،
commit `b282c878`) هم روی همین DB اعمال شد — پیش از این صفر پیشرفت داشت، چون
`bazaar_rial_verify` (ساخته‌شده در کارت ۱۶) تا این لحظه هنوز به آن نقطه migrate
نشده بود؛ کار من نبود، فقط پیش‌نیاز لازم برای رسیدن به migration خودم.

## بهبودها / انحراف از کارت

- تبدیل `register` به `Controller` برای سه فیلد پولی طبق کارت الزامی بود (برای
  استفادهٔ صحیح از `moneyInputValue`/`parseMoneyInput` به همان شکل کارت ۰۳b/۱۰)؛
  این یعنی تایپ آن سه فیلد در `FormValues` هم باید از `string` به `number | null`
  عوض شود — کارت صریح این را نگفته بود ولی بدون آن الگوی `moneyInputValue` درست
  کار نمی‌کرد. گزارش می‌شود چون سطح کارت را کمی گسترش داد (تایپ interface) ولی از
  مسیر خود کارت (owned paths) بیرون نرفت.
- fallback دخیره‌سازی از `||` به `??` عوض شد — دقیق‌تر برای مقدار `number | null`
  (فیلد صفرشدهٔ عمدی دیگر هیچ‌وقت نمی‌تواند با رشتهٔ خالی قاطی شود، چون دیگر رشته
  نیست).
