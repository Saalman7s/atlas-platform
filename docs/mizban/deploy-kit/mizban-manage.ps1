# Mizban standalone — install / update / reset-password / destroy (Windows)
#
# یک اسکریپت برای همه‌چیز. همیشه از همین پوشه (deploy-kit) اجرا کنید.
#
# Usage (PowerShell):
#   .\mizban-manage.ps1                          نصب اولیه (اگر نصب نشده) یا بروزرسانی (اگر نصب شده)
#   .\mizban-manage.ps1 reset-password [username] ریست پسورد SuperAdmin (پیش‌فرض: admin)
#   .\mizban-manage.ps1 destroy                   ⚠️ حذف کامل (کانتینرها + تمام داده‌ها)
#   .\mizban-manage.ps1 logs                       نمایش لاگ زنده‌ی اپ
#
# پیش‌نیاز: Docker Desktop نصب و در حال اجرا باشد.

param(
  [string]$Action = "install",
  [string]$Username = "admin"
)

$ErrorActionPreference = "Stop"
Set-Location -Path $PSScriptRoot

$ComposeArgs = @("-f", "docker-compose.mizban.yml", "--env-file", ".env.mizban")
$Volume = "mizban-standalone_mizban_postgres_data"

function Invoke-Compose {
  docker compose @ComposeArgs @args
}

function Ensure-Env {
  if (-not (Test-Path ".env.mizban")) {
    Copy-Item ".env.mizban.example" ".env.mizban"
    Write-Host "📝 فایل .env.mizban ساخته شد. لطفاً مقادیر زیر را ویرایش کنید و دوباره اسکریپت را اجرا کنید:"
    Write-Host "   POSTGRES_PASSWORD, NEXTAUTH_SECRET, NEXTAUTH_URL"
    Write-Host "   notepad .env.mizban"
    exit 1
  }
}

function Test-Installed {
  $found = docker volume ls -q --filter "name=^$Volume`$"
  return [bool]$found
}

function Wait-Healthy {
  Write-Host "⏳ منتظر بالا آمدن سرویس..."
  for ($i = 0; $i -lt 60; $i++) {
    $status = docker inspect --format '{{.State.Health.Status}}' mizban-app 2>$null
    if ($status -eq "healthy") { return $true }
    Start-Sleep -Seconds 2
  }
  Write-Host "⚠️  سرویس در زمان انتظار healthy نشد؛ برای بررسی: docker logs mizban-app"
  return $false
}

function Print-PasswordIfPresent {
  $logLines = docker logs mizban-app 2>&1
  $pwLine = $logLines | Select-String "password:" | Select-Object -Last 1
  if ($pwLine) {
    Write-Host ""
    Write-Host "═══════════════════════════════════════════════════"
    Write-Host "  🔑 اطلاعات ورود اولیه (همین الان در جای امنی ذخیره کنید):"
    Write-Host "     username: admin"
    Write-Host "     $pwLine"
    Write-Host "  ⚠️  این پسورد دیگر جایی نمایش داده نمی‌شود مگر با دستور reset-password."
    Write-Host "═══════════════════════════════════════════════════"
    Write-Host ""
  }
}

function Do-InstallOrUpdate {
  Ensure-Env
  if (Test-Installed) {
    Write-Host "🔄 نصب موجود شناسایی شد — در حال بروزرسانی به آخرین نسخه‌ی ایمیج..."
    Invoke-Compose pull mizban
    Invoke-Compose up -d
    Wait-Healthy | Out-Null
    Write-Host "✅ بروزرسانی انجام شد."
    Invoke-Compose ps
  } else {
    Write-Host "🆕 نصب اولیه شناسایی شد — در حال راه‌اندازی..."
    Invoke-Compose pull mizban
    Invoke-Compose up -d
    Wait-Healthy | Out-Null
    Print-PasswordIfPresent
    Write-Host "✅ نصب انجام شد. دسترسی: از مقدار NEXTAUTH_URL در .env.mizban استفاده کنید."
  }
}

function Do-ResetPassword {
  $running = docker ps --format '{{.Names}}' | Select-String '^mizban-app$'
  if (-not $running) {
    Write-Host "❌ کانتینر mizban-app در حال اجرا نیست."
    exit 1
  }
  docker exec mizban-app node ./prisma/mizban/reset-superadmin-password.js $Username
}

function Do-Destroy {
  Write-Host "⚠️  این عملیات کانتینرها را متوقف و تمام داده‌ها (دیتابیس + عکس‌ها + ولوم‌ها) را برای همیشه حذف می‌کند."
  $confirm = Read-Host "برای تایید عبارت DELETE را تایپ کنید"
  if ($confirm -ne "DELETE") {
    Write-Host "لغو شد."
    exit 1
  }
  Invoke-Compose down -v
  Write-Host "🗑️  حذف کامل انجام شد."
}

function Do-Logs {
  docker logs -f mizban-app
}

switch ($Action) {
  "install"        { Do-InstallOrUpdate }
  "update"         { Do-InstallOrUpdate }
  "reset-password" { Do-ResetPassword }
  "destroy"        { Do-Destroy }
  "logs"           { Do-Logs }
  default {
    Write-Host "Usage: .\mizban-manage.ps1 [install|reset-password [username]|destroy|logs]"
    exit 1
  }
}
