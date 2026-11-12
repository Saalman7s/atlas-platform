# کارت ۲۱ — `ledger.sh add-session` ⇒ Timesheet روی Task ی ERP (TASK_MANAGEMENT §۵ مرحله‌ی ۳)

> SMO-M63 · کارگر impl-build · برنامه: `../PLAN-PHASE2.md` ت۵، `docs/core/ops/TASK_MANAGEMENT.md` §۳ و §۵ مرحله‌ی ۳ · پیش‌نیاز: کارت ۱۹-ابزار (`7c1bc7c8`).
> مالک مسیر: **فقط** `scripts/ops/ledger.sh` (بخش پل ERP و `cmd_add_session`) و بند §۵ مرحله‌ی ۳ در `docs/core/ops/TASK_MANAGEMENT.md` (یک خط «✅ پیاده شد، کارت ۲۱»).

## وضع فعلی
- `claim --task <Task>` ردیف باز با `erp_task` می‌نویسد و Comment می‌گذارد؛ `add-session` همان `erp_task` را جلو می‌برد و فقط Comment بستن می‌گذارد (`erp_comment_on_close`). کانفیگ: `~/.config/atlas/erpnext.env` (۶۰۰، بیرون گیت، به dev اشاره دارد). پل **هرگز fatal نیست**.
- ردیف باز `claimed_at` و ردیف بسته `closed_at` (UTC ISO) دارد؛ `--session` ممکن است `cost_usd`/`ctx_pct`/`model` را روی ردیف بگذارد.

## کار
1. وقتی ردیف بسته `erp_task` دارد، **علاوه بر** Comment یک Timesheet بساز: یک `time_logs` با `task`=همان Task، `project`=پروژه‌ی Task (با GET بخوان)، `from_time`=`claimed_at` (به وقت محلی سایت ERP، بی tz — رفتار ERPNext را روی dev بسنج)، `hours`=(closed_at − claimed_at) به ساعت با دو رقم اعشار و کمینه‌ی ۰٫۰۱، `activity_type` = یکی از Activity Type های ساخته‌ی `scripts/erpnext/desired.mjs` (مناسب‌ترین برای کار توسعه؛ نامش را از همان فایل بگیر، حدس نزن)، `description` = `<code>: <title>` + `cost_usd`/`ctx_pct`/`model` اگر هست + کامیت‌ها. اگر `claimed_at` نیست (نوبت بی claim) Timesheet نساز، فقط Comment مثل امروز.
2. Timesheet را submit نکن (draft بماند) مگر روی dev ثابت شود draft در گزارش Project حساب نمی‌شود — در این صورت submit کن و در گزارش بنویس چرا.
3. idempotent: اگر برای همان `code` روی همان Task از پیش Timesheet هست (فیلتر روی `time_logs.task` + متن code در description یا فیلد مناسب)، دوباره نساز.
4. هر خطای ERP ⇒ هشدار stderr مثل `_erp_warn`، ردیف دفتر سالم، کد خروج 0.
5. اگر ERPNext برای Timesheet `employee` لازم دارد یا کاربر سرویس مجوز ندارد: روی dev بسنج و گزارش بده؛ در desired.mjs/provision چیزی عوض نکن (مالکش نیستی) — چیزی که لازم است را دقیق در گزارش بنویس.

## آزمون پذیرش (روی dev، هرگز روی `docs/core/ops/ledger/sessions.jsonl` واقعی)
- با فایل دفتر آزمایشی (همان راهی که ledger.sh برای جابه‌جایی مسیر دفتر دارد؛ اگر ندارد یک env مثل `LEDGER_SESSIONS_PATH` اضافه کن و در سرتیتر فایل مستند کن): `claim --task <TASK-dev>` ⇒ `add-session` ⇒ یک Timesheet با hours درست و task/project درست؛ اجرای دوباره‌ی add-session ⇒ Timesheet دوم ساخته نشود.
- `add-session` بی erp_task ⇒ هیچ فراخوانی ERP.
- erpnext.env موقتاً به مسیر نبود اشاره کند (env جابه‌جایی مسیر کانفیگ، اگر هست) ⇒ هشدار، خروج 0.
- پاک‌سازی: Timesheet/Comment های آزمایشی روی dev را با نام حذف کن (cancel اگر submit شده)؛ فایل دفتر آزمایشی را پاک کن. فایل موقت فقط زیر `$CLAUDE_JOB_DIR/tmp` یا مسیر یکتای خودت، نه حذف glob در `/tmp`.
- `bash -n scripts/ops/ledger.sh` و `ledger.sh open` سبز.

## کامیت
`feat(ops): ledger add-session ⇒ ERP Timesheet on linked Task (SMO-M63 card 21)` — فقط مسیرهای مالک با `git add <مسیر>`. کلید/توکن در هیچ خروجی، کامیت یا گزارش نیاید.
