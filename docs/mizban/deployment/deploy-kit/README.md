# Mizban — بسته‌ی نصب (Deploy Kit)

این پوشه خودکفاست: همه‌ی فایل‌های لازم برای نصب Mizban روی سیستم مشتری همین‌جاست.
کل پوشه‌ی `deploy-kit` را (فلش/شبکه) روی سیستم مقصد کپی کنید — نیازی به کلون مونوریپو نیست.

> این مسیر برای نصب **مستقل/آفلاین** روی سرور مشتری است. اگر مِیزبان قرار است روی
> زیرساخت مشترک SaaS اطلس (همان سروری که etebar/payroll هستند) دیپلوی شود، از
> `docker-compose.prod.yml --profile mizban` در ریشه‌ی مونوریپو استفاده کنید — تعریف
> سرویس در آن‌جا منبع حقیقت است و این پوشه فقط نسخه‌ی توزیع آفلاینش می‌باشد (جزئیات: بالای `docker-compose.mizban.yml` همین پوشه).

## کدام مسیر؟

| | Docker (این پوشه) | بدون Docker |
|---|---|---|
| پیش‌نیاز | Docker Desktop/Engine + اینترنت (برای pull از رجیستری) | فقط Node.js + PostgreSQL |
| سند | همین README | [`NATIVE_DEPLOYMENT.md`](./NATIVE_DEPLOYMENT.md) |
| مناسب برای | سیستمی که Docker رویش نصب می‌شود | ویندوز بدون virtualization/Hyper-V |

## مسیر Docker — نصب و بروزرسانی با یک فایل اجرایی

### پیش‌نیاز
- Docker Desktop (ویندوز) یا Docker Engine (لینوکس) نصب و در حال اجرا
- دسترسی اینترنت برای `docker pull` از `registry.aatilis.ir` (یک‌بار `docker login registry.aatilis.ir` لازم است)

### مرحله‌ی اول (فقط یک‌بار)
```
cd deploy-kit
cp .env.mizban.example .env.mizban      # ویندوز: copy .env.mizban.example .env.mizban
notepad .env.mizban                      # لینوکس: nano .env.mizban
```
مقادیر `POSTGRES_PASSWORD`، `NEXTAUTH_SECRET` (رشته‌ی تصادفی)، `NEXTAUTH_URL` (آدرس IP سیستم روی LAN، مثلاً `http://192.168.1.50:3015`) را پر کنید.

### نصب / بروزرسانی — یک دستور، برای همیشه

**لینوکس/مک:**
```bash
./mizban-manage.sh
```
**ویندوز (PowerShell):**
```powershell
.\mizban-manage.ps1
```
> اگر خطای «اجرای اسکریپت در این سیستم غیرفعال شده» دیدید (Execution Policy پیش‌فرض ویندوز)، یکی از این راه‌ها:
> ```powershell
> powershell -ExecutionPolicy Bypass -File .\mizban-manage.ps1
> # یا یک‌بار برای همیشه (نیاز به admin ندارد):
> Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
> # اگر فایل از فلش/دانلود کپی شده و "بلاک" شده:
> Unblock-File .\mizban-manage.ps1
> ```

این اسکریپت خودش تشخیص می‌دهد:
- **اگر اولین بار است** (نصب نشده): استک را بالا می‌آورد و پسورد اولیه‌ی `admin` را همان یک‌بار چاپ می‌کند — **همان لحظه در جای امنی ذخیره کنید**، دیگر جایی نمایش داده نمی‌شود.
- **اگر از قبل نصب شده**: یعنی الان دارید بروزرسانی می‌کنید — آخرین نسخه‌ی ایمیج را از رجیستری pull و کانتینر اپ را (بدون از دست رفتن داده‌ی دیتابیس) بازسازی می‌کند.

هر وقت نسخه‌ی جدید اپ روی رجیستری push شد (`./scripts/deploy/turbo-build.sh mizban` در دفتر)، فقط همین یک دستور را دوباره روی سیستم مقصد اجرا کنید.

### ریست پسورد SuperAdmin
اگر پسورد اولیه گم شد:
```bash
./mizban-manage.sh reset-password          # لینوکس — یوزرنیم پیش‌فرض admin
.\mizban-manage.ps1 reset-password         # ویندوز
```
پسورد جدید فقط همان لحظه چاپ می‌شود.

### حذف کامل (⚠️ خطرناک)
همه‌ی داده‌ها (دیتابیس + عکس‌ها + ولوم‌ها) را برای همیشه پاک می‌کند:
```bash
./mizban-manage.sh destroy
.\mizban-manage.ps1 destroy
```
نیاز به تایپ عبارت `DELETE` برای تایید دارد.

### لاگ زنده
```bash
./mizban-manage.sh logs
.\mizban-manage.ps1 logs
```

### بکاپ / بازیابی
بکاپ خودکار روزانه توسط سرویس `backup` در `docker-compose.mizban.yml` انجام می‌شود (در `./backups/mizban`).
بازیابی دستی: `sh scripts/mizban-restore.sh ./backups/mizban/mizban_db_<timestamp>.sql.gz`
(روی ویندوز از طریق Git Bash یا WSL.)

## محتویات این پوشه
```
deploy-kit/
├── README.md                    ← همین فایل
├── NATIVE_DEPLOYMENT.md         ← راهنمای نصب بدون Docker
├── docker-compose.mizban.yml
├── .env.mizban.example
├── mizban-manage.sh             ← نصب/بروزرسانی/ریست‌پسورد/حذف — لینوکس
├── mizban-manage.ps1            ← همان، ویندوز
├── scripts/
│   ├── mizban-backup.sh         ← اجراشونده داخل کانتینر backup (خودکار)
│   └── mizban-restore.sh        ← اجرا از هاست برای بازیابی دستی
└── native/                      ← بخش‌های قابل‌استفاده‌ی مجدد نصب بدون Docker (جزئیات: NATIVE_DEPLOYMENT.md)
    ├── .env.mizban-native.example
    ├── db-migrations/            ← همه‌ی migration‌های SQL، هم‌گام با packages/core/database/prisma/mizban/migrations
    └── scripts/                  ← 1-init-database.ps1, 2-start-mizban.ps1, backup-mizban.ps1, restore-mizban.ps1, load-env.ps1
```
