# مشترک بین اسکریپت‌ها: خواندن .env.mizban-native و ست کردن متغیرهای محیطی
param(
  [string]$EnvFile = (Join-Path $PSScriptRoot "..\.env.mizban-native")
)

if (-not (Test-Path $EnvFile)) {
  Write-Error "فایل $EnvFile پیدا نشد. اول از .env.mizban-native.example کپی و پر کنید."
  exit 1
}

Get-Content $EnvFile | ForEach-Object {
  $line = $_.Trim()
  if ($line -and -not $line.StartsWith('#') -and $line.Contains('=')) {
    $parts = $line.Split('=', 2)
    $key = $parts[0].Trim()
    $value = $parts[1].Trim()
    [System.Environment]::SetEnvironmentVariable($key, $value, 'Process')
  }
}

$env:DATABASE_URL = "postgresql://$($env:POSTGRES_USER):$($env:POSTGRES_PASSWORD)@$($env:POSTGRES_HOST):$($env:POSTGRES_PORT)/$($env:POSTGRES_DB)"
$env:MIZBAN_DATABASE_URL = $env:DATABASE_URL

# محل psql/pg_dump اگر در PATH نیست (نصب پیش‌فرض PostgreSQL ویندوز)
$pgBinCandidates = Get-ChildItem "C:\Program Files\PostgreSQL" -Directory -ErrorAction SilentlyContinue |
  Sort-Object Name -Descending | Select-Object -First 1
if ($pgBinCandidates) {
  $env:PATH = "$($pgBinCandidates.FullName)\bin;$env:PATH"
}
