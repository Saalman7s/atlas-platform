# کارت ۲۲ — قالب HANDOFF و کارت شروع مدیر: لینک Task ی ERP (TASK_MANAGEMENT §۵ مرحله‌ی ۴)

> SMO-M63 · کارگر impl-chore · برنامه: `docs/core/ops/TASK_MANAGEMENT.md` §۲ (سطرهای MANAGER_CARD و impl-handoff) و §۵ مرحله‌ی ۴.
> مالک مسیر: `.claude/commands/impl-handoff.md`، `docs/core/ops/MANAGER_CARD.md`، `docs/core/ops/IMPLEMENTATION_MANAGEMENT.md` (فقط یک بند در §۴ قالب PACK/کارت)، و بند §۵ مرحله‌ی ۴ در `docs/core/ops/TASK_MANAGEMENT.md` (یک خط «✅ کارت ۲۲»). `scripts/ops/ledger.sh` مال کارت ۲۱ است — دست نزن.

## کار (فقط متن، بی بازنویسی)
1. `impl-handoff.md`: در قالب سرتیتر HANDOFF یک خط اختیاری: `ERP task: <TASK-…> (erp.aatilis.ir/app/task/<TASK-…>)` — «اگر نوبت با `ledger.sh claim --task` باز شده یا PACK ستون ERP دارد؛ نام را از ردیف باز دفتر (`erp_task`) بخوان: `ledger.sh open --json`». اگر ردیف `open --json` فیلد `erp_task` ندارد، فقط همین را در گزارش بگو (کد را عوض نکن).
2. `MANAGER_CARD.md`: یک خط در چک‌لیست شروع: «اگر کار Task ی ERP دارد: `ledger.sh task-find --app <app>` ⇒ `claim --task <TASK-…>`».
3. `IMPLEMENTATION_MANAGEMENT.md` §۴: یک جمله «جدول مالکیت PACK می‌تواند ستون `ERP` (نام Task) داشته باشد؛ وضعیت تسک منبع حقیقتش ERP است (TASK_MANAGEMENT §۴)».
4. لحن و زبان هر فایل را نگه دار (فارسی/انگلیسی همان فایل).

## پذیرش
`git diff --stat` فقط همین ۴ فایل و هر کدام ≤۶ خط افزوده؛ هیچ حذف معنادار.

## کامیت
`docs(ops): HANDOFF/manager card link ERP Task (SMO-M63 card 22)` — `git add <مسیر>` فقط.
