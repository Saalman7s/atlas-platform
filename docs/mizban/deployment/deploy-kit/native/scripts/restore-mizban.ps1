# بازیابی از یک فایل بکاپ. ⚠️ دیتابیس فعلی را drop/recreate می‌کند.
param(
  [Parameter(Mandatory=$true)][string]$BackupZip
)
. "$PSScriptRoot\load-env.ps1"
$env:PGPASSWORD = $env:POSTGRES_PASSWORD

$tmpSql = Join-Path $env:TEMP "mizban_restore.sql"
Expand-Archive -Path $BackupZip -DestinationPath $env:TEMP -Force
$extracted = Get-ChildItem $env:TEMP -Filter "mizban_db_*.sql" | Sort-Object LastWriteTime -Descending | Select-Object -First 1

Write-Host "⚠️ در حال drop/recreate دیتابیس $($env:POSTGRES_DB) ..." -ForegroundColor Yellow
dropdb -U $env:POSTGRES_USER -h $env:POSTGRES_HOST -p $env:POSTGRES_PORT --if-exists $env:POSTGRES_DB
createdb -U $env:POSTGRES_USER -h $env:POSTGRES_HOST -p $env:POSTGRES_PORT $env:POSTGRES_DB
psql -U $env:POSTGRES_USER -h $env:POSTGRES_HOST -p $env:POSTGRES_PORT -d $env:POSTGRES_DB -v ON_ERROR_STOP=1 -f $extracted.FullName

Remove-Item $extracted.FullName -Force
Write-Host "✅ بازیابی کامل شد." -ForegroundColor Green
