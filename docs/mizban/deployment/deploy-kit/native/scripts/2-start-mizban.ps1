# اجرای دستی اپ (برای تست). برای اجرای دائمی به‌عنوان سرویس، به NATIVE_DEPLOYMENT.md
# بخش «اجرا به‌عنوان سرویس ویندوز» مراجعه کنید.
. "$PSScriptRoot\load-env.ps1"

Push-Location (Join-Path $PSScriptRoot "..\app\apps\mizban")
Write-Host "▶ Mizban روی پورت $($env:PORT) بالا می‌آید — http://localhost:$($env:PORT)" -ForegroundColor Cyan
node server.js
Pop-Location
