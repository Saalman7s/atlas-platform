# کارت ۰۲ — نتایج اجرا

**وضعیت: done.**

## فایل‌ها

- `packages/core/database/prisma/bazaar/migrations/20261101000100_rial_convert_amounts/migration.sql` (تازه)
- `packages/core/database/prisma/bazaar/scripts/rial-migration-report.ts` (تازه)
- `packages/core/database/package.json` — یک خط `db:rial-report:bazaar` (بعد از `:55`)

Commit: `b282c878`

## دیتابیس استفاده‌شده برای تست زنده

**`bazaar_rial_c02`** — کپی از `bazaar_rial_verify` با `createdb -T bazaar_rial_verify bazaar_rial_c02`
(سایر سشن‌ها روی `bazaar_rial_verify` خودش تست می‌گیرند؛ طبق دستور نسخهٔ شخصی ساخته شد و
بعد از پایان تست با `DROP DATABASE bazaar_rial_c02` حذف شد — چیزی روی دیسک نمانده).

## ۹۲ ستون × ۱۰، به‌ازای جدول

۳۰ مدل، دقیقاً همان گروه‌بندی کارت ۰۱ (`verify-results/card01.md`):
AccountingPeriod(13) · AssetDisposal(3) · CapitalMove(1) · Category(3) ·
DepreciationEntry(3) · DepreciationRun(1) · ExpenseAllocation(1) · ExpenseDoc(1) ·
FixedAsset(3) · ImportBatchItem(4) · InventoryValuationLine(2) ·
InventoryValuationSnapshot(1) · Invoice(7) · InvoiceItem(4) · Organization(4) ·
Payment(1) · PaymentOut(1) · PriceCampaign(2) · Product(3) · ProductionInput(2) ·
ProductionOrder(2) · ProfitDistribution(5) · PurchaseInvoice(3) ·
PurchaseInvoiceItem(6) · SalesReturn(5) · SalesReturnItem(4) · Shift(4) ·
SponsorAgreement(1) · SponsorBeneficiary(1) · StockMove(1) = **92**.

`grep -c '\* 10' migration.sql` → **92**.

## استثناها — فقط داخل کامنت

`grep -niE 'JournalLine|JournalEntry|PeriodReopenBackup' migration.sql` → **۷ تطبیق**،
همه داخل بلوک کامنت بالای فایل (فهرست استثنا + بند down + یادداشت OQ-3) — هیچ‌کدام
داخل یک `UPDATE` واقعی نیست.

## گزارش پیش‌از‌اجرا (`db:rial-report:bazaar`)

روی `bazaar_rial_c02` با `ALLOW_DB=bazaar_rial_c02` (نگهبان پیش‌فرض `bazaar_rial_verify`
است و بدون `ALLOW_DB` رد می‌کند — تست شد، خروج با کد ۱ و پیام رد).

- ۹۲ ردیف (یکی به‌ازای هر ستون) با `rows`/`min`/`max`/`overflow_after_x10` — همه
  `overflow_after_x10 = 0` روی داده‌ی سنجیده‌شده (سه نصب واقعی فعلاً خیلی کوچک‌تر از
  سقف `Number.MAX_SAFE_INTEGER` هستند).
- بخش جدول `Organization`: قبل (`false`/`INVOICE_AND_PRINT`) → بعد (`true`/`INVOICE_AND_PRINT`).
- خروج با کد **۰**.

## اجرای migration و راستی‌آزمایی داده

seed سه ردیف شناخته‌شده قبل از migration:

| | قبل | بعد | نسبت |
|---|---|---|---|
| `Invoice c02-inv-1 .total` | 100000 | **1000000** | ×۱۰ |
| `Invoice c02-inv-2 .total` | 200000 | **2000000** | ×۱۰ |
| `Invoice c02-inv-3 .total` | 999999 | **9999990** | ×۱۰ |
| `JournalLine c02-jl-1 .debit/.credit` | 500000 / 0 | **500000 / 0** | بدون تغییر |
| `JournalLine c02-jl-2 .debit/.credit` | 0 / 500000 | **0 / 500000** | بدون تغییر |
| `Organization aatilis .displayTomanInsteadOfRial` | false | **true** | — |
| `Organization aatilis .tomanDisplayScope` | INVOICE_AND_PRINT | **INVOICE_AND_PRINT** | — |

`PeriodReopenBackup` — یک ردیف تست ساخته شد، `payloadSha256` قبل/بعد از migration
بایت‌به‌بایت یکسان ماند (`af0b4484…f33b79`)، و با `encode(sha256(convert_to(payload…)），'hex')`
روی همان رشتهٔ اصلی دوباره حساب شد و دقیقاً مطابقت داد.

## انحراف‌ها و بهبودها

- گزارش علاوه بر شمارش ۹۲ ستون مندرج، خودش هم `stats.length !== 92` را چک می‌کند و
  اگر فهرست `MONEY_COLUMNS` با کارت ۰۱ هم‌راستا نماند با کد ۱ خارج می‌شود — یک نگهبان
  که کارت نخواسته بود ولی جلوی «گزارش روی فهرست غلط» را می‌گیرد.
- نگهبان DB گزارش از الگوی `phase19-verify-fixture.ts:80-95` است ولی به‌جای رد قطعی،
  `ALLOW_DB=<name>` را می‌پذیرد (دقیقاً چیزی که کارت خواسته بود) — چون این اسکریپت
  فقط می‌خواند، ریسک override کمتر از اسکریپت‌های نویسنده است.
- `MAX_SAFE_RIAL` در گزارش عمداً دوباره hardcode شد (`Number.MAX_SAFE_INTEGER`) به‌جای
  import از `apps/bazaar/lib/money/decimal.ts` — این یک اسکریپت `packages/**` است و
  نباید به `apps/**` گره بخورد؛ مقدار با کامنت به همان منبع ارجاع داده شده.

## نیازمند بیرون از مسیرهای من

هیچ‌چیز. NQ-1 (تنها بلوکِ کارت ۰۲) با پاسخ `الف` ۰۴ (BZR-M28) پیاده شد — دامنه
همان `INVOICE_AND_PRINT` ماند، تغییری در `UPDATE` لازم نشد.
