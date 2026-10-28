# دستور به EXC — فایل نقش‌های سازمان (`roles.json`)

از: SMO-M19 · تاریخ: ۱۴۰۵/۰۸/۰۶ · تصمیم سعید (همان روز): «دستورش را بده بدم به exec انجام بده».

## چرا
تصمیم ۱۲ ی سعید (PACK ی `smart-org/chat`): دکمه‌ی «جدید» در پنل = انتخاب یک نقش از فهرست مدیرهای سازمان ⇒
(الف) اگر مدیر زنده یا نیمه‌کاره‌ی همان نقش هست ⇒ همان بالا می‌آید (wake)؛ (ب) اگر همه بسته و تحویل‌شده‌اند ⇒ نوبت تازه با کد بعدی دفتر.
منبع فهرست = «JSON ی نقش‌ها که مدیر بهینه‌سازی می‌سازد». سنجیده (SMO-M19، `DESIGN-51.md`): **امروز وجود ندارد.**
آنچه هست: `docs/core/ops/ledger/apps.tsv` (کد، slug، برچسب، `role`) و `sessions.jsonl` + `scripts/ops/ledger.sh claim`. نقش‌ها در
`aatilis_ops/سازمان/**` پوشه + `کارتابل.md` اند، بی فایل ماشین‌خوان.

## خواسته
یک فایل ماشین‌خوان، با مالک EXC، که هر نقش/اپ قابل‌شروع را با هرچه برای **ساختن نوبت تازه** لازم است فهرست کند.
قرارداد حداقلی (پنل همین فیلدها را می‌خواند؛ فیلد اضافه آزاد است):

```json
[{ "code": "SMO", "kind": "app", "label": "سازمان هوشمند", "station": "zeynali",
   "cwd": "/home/saeed/projects/atlas-platform", "model": "opus", "active": true,
   "titleTemplate": "مدیر — سازمان هوشمند / <موضوع> (<کد>)", "firstTurnHint": "docs/smart-org/tasks/chat/HANDOFF.md" }]
```

- `code` همان پیشوند `ledger.sh` (SMO، CORE، PMO، EXC، …)؛ `kind` = `role` (نقش سازمان) یا `app` (مدیر اپ).
- `station`/`cwd`/`model` در `apps.tsv` نیستند و بی آن‌ها زنجیره‌ی تازه ساخته نمی‌شود — این سه، اصل کارند.
- `active:false` ⇒ در پنل نمایش داده نشود.
- `firstTurnHint` = سندی که نوبت اول باید بخواند (HANDOFF یا کارتابل).

## تصمیم‌هایی که با EXC است
مسیر فایل (پیشنهاد: `docs/core/ops/ledger/roles.json` کنار `apps.tsv`، تا `ledger.sh` و session-console هر دو بخوانند)؛ اینکه
از `apps.tsv` تولید شود یا دستی نگه داشته شود؛ و یک `ledger.sh roles --check` که فیلدهای اجباری را بسنجد.

## مرز
EXC فقط فایل و ابزار دفتر را می‌سازد. خواندنش در session-console و پنل کار کارت‌های ۵۴/۵۶/۵۷ ی SMO است. پس از کامیت، sha را در
`docs/smart-org/tasks/chat/HANDOFF.md` یا با پیام به مدیر زنده‌ی SMO بدهید.
