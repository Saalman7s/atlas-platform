# بکاپ روزانه — از طریق Windows Task Scheduler زمان‌بندی کنید (به NATIVE_DEPLOYMENT.md مراجعه کنید).
param(
  [string]$BackupDir = (Join-Path $PSScriptRoot "..\backups"),
  [int]$Keep = 14
)
. "$PSScriptRoot\load-env.ps1"

New-Item -ItemType Directory -Force -Path $BackupDir | Out-Null
$env:PGPASSWORD = $env:POSTGRES_PASSWORD
$stamp = Get-Date -Format "yyyyMMdd_HHmmss"
$outFile = Join-Path $BackupDir "mizban_db_$stamp.sql"

Write-Host "▶ گرفتن بکاپ از $($env:POSTGRES_DB) ..." -ForegroundColor Cyan
pg_dump -U $env:POSTGRES_USER -h $env:POSTGRES_HOST -p $env:POSTGRES_PORT -d $env:POSTGRES_DB -f $outFile
if ($LASTEXITCODE -ne 0) {
  Write-Error "❌ بکاپ ناموفق بود."
  exit 1
}
Compress-Archive -Path $outFile -DestinationPath "$outFile.zip" -Force
Remove-Item $outFile
Write-Host "✅ بکاپ ذخیره شد: $outFile.zip" -ForegroundColor Green

# نگه‌داری فقط $Keep نسخه‌ی آخر
Get-ChildItem $BackupDir -Filter "mizban_db_*.zip" | Sort-Object LastWriteTime -Descending |
  Select-Object -Skip $Keep | Remove-Item -Force
