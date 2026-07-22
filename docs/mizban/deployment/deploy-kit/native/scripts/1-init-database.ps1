# اجرای یک‌بار: ساخت دیتابیس (اگر نبود) + اجرای migration ها + seed اولیه SUPERADMIN
# پیش‌نیاز: PostgreSQL نصب و سرویس آن در حال اجرا باشد؛ psql در PATH یا مسیر پیش‌فرض نصب باشد.
. "$PSScriptRoot\load-env.ps1"

Write-Host "▶ بررسی/ساخت دیتابیس $($env:POSTGRES_DB) ..." -ForegroundColor Cyan
$env:PGPASSWORD = $env:POSTGRES_PASSWORD
$dbExists = psql -U $env:POSTGRES_USER -h $env:POSTGRES_HOST -p $env:POSTGRES_PORT -tAc `
  "SELECT 1 FROM pg_database WHERE datname='$($env:POSTGRES_DB)'" postgres
if ($dbExists -ne "1") {
  createdb -U $env:POSTGRES_USER -h $env:POSTGRES_HOST -p $env:POSTGRES_PORT $env:POSTGRES_DB
  Write-Host "✅ دیتابیس ساخته شد." -ForegroundColor Green
} else {
  Write-Host "ℹ️ دیتابیس از قبل موجود است." -ForegroundColor Yellow
}

Write-Host "▶ اجرای migration ها به ترتیب ..." -ForegroundColor Cyan
$migrationsDir = Join-Path $PSScriptRoot "..\db-migrations"
Get-ChildItem $migrationsDir -Filter "*.sql" | Sort-Object Name | ForEach-Object {
  Write-Host "  - $($_.Name)"
  psql -U $env:POSTGRES_USER -h $env:POSTGRES_HOST -p $env:POSTGRES_PORT -d $env:POSTGRES_DB -v ON_ERROR_STOP=1 -f $_.FullName
  if ($LASTEXITCODE -ne 0) {
    Write-Error "❌ اجرای $($_.Name) با خطا مواجه شد."
    exit 1
  }
}
Write-Host "✅ همه migration ها اجرا شدند." -ForegroundColor Green

Write-Host "▶ ساخت کاربر SUPERADMIN اولیه (در صورت نبود) ..." -ForegroundColor Cyan
Push-Location (Join-Path $PSScriptRoot "..\app\apps\mizban")
node seed-prod.js
Pop-Location

Write-Host "⚠️ پسورد SUPERADMIN فقط همین یک‌بار در خروجی بالا چاپ شد — همین الان در جای امنی ذخیره کنید." -ForegroundColor Yellow
