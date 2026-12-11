# رشدانه+ — راهنمای اجرای سرور تولید (پورت ۳۰۲۲)

این سند روش صحیح بالا آوردن اپ رشدانه+ در محیط تولید روی این میزبان را می‌گوید.
علت اصلی خرابی ورود در گذشته، **پروسهٔ قدیمی `next-server`** بود که روی پورت ۳۰۲۲ مانده بود و
chunkهای JS جدید را ۴۰۴ می‌داد (ChunkLoadError → hydration شکسته → فرم ورود پیش نمی‌رفت).
پس از هر build، پروسهٔ قدیمی را بکش و سرور را از نو start کن.

## ۱. پیش‌نیازها

- شاخهٔ کاری: `feat/salman/bonyad-bale-otp` در `/home/salman/Desktop/Roshdaneh+`.
- پوشهٔ اپ: `apps/roshdaneh`.
- فایل env: `apps/roshdaneh/.env.local` (commit نمی‌شود) با حداقل:
  - `NEXTAUTH_URL=http://192.168.254.32:3022`
  - `PORT`/`HOSTNAME` در زمان اجرا ست می‌شوند (بخش ۴).
  - `ROSHDANEH_DATABASE_URL`, `BONYAD_ROSHD_DATABASE_URL`, `NEXTAUTH_SECRET`, و بقیهٔ کلیدها.
- Node ≥ 22، pnpm ≥ 9 (برای build).

## ۲. Build (پیش از start)

```bash
cd /home/salman/Desktop/Roshdaneh+/apps/roshdaneh
npm run build
```

`npm run build` فایل‌های static را داخل `.next/standalone/...` هم کپی می‌کند، ولی ما از
**standalone server.js استفاده نمی‌کنیم** (بخش ۴) چون serving فایل‌های static در آن مشکل دارد.

## ۳. کشتن پروسهٔ قدیمی (الزامی)

پیش از هر start، پورت ۳۰۲۲ را خالی کن. یک پروسهٔ قدیمی کافی است تا کل اپ را بشکند.

```bash
# ۱) چه چیزی روی ۳۰۲۲ گوش می‌دهد؟
ss -ltnp | grep 3022
# یا
lsof -i :3022

# ۲) همهٔ next-serverهای مربوط به این اپ را بکش (به PIDهای بالا نگاه کن)
pkill -f "apps/roshdaneh.*next" 2>/dev/null || true
# یا دقیق‌تر: kill <PID>

# ۳) تأیید خالی بودن پورت
ss -ltnp | grep 3022 && echo "⚠️ هنوز چیزی روی ۳۰۲۲ است" || echo "✅ پورت ۳۰۲۲ خالی است"
```

> **نکته:** فقط پروسه‌های این اپ را بکش. اپ‌های دیگر (etebar و غیره) پورت‌های خودشان را دارند.

## ۴. Start (روش صحیح)

از `next start` استفاده کن، نه `npm start` (standalone). `HOSTNAME` باید آدرسی باشد که کاربران
از آن می‌رسند، تا Next روی آن IP گوش دهد و `NEXTAUTH_URL` با آن یکی باشد.

```bash
cd /home/salman/Desktop/Roshdaneh+/apps/roshdaneh
PORT=3022 HOSTNAME=192.168.254.32 npx next start
```

یا با اسکریپت کمکی (بخش ۶):

```bash
cd /home/salman/Desktop/Roshdaneh+
bash apps/roshdaneh/scripts/start-prod.sh
```

اسکریپت پروسهٔ قدیمی را می‌کشد و سپس `next start` را اجرا می‌کند.

## ۵. بررسی پس از start

```bash
# پورت گوش می‌دهد؟
ss -ltnp | grep 3022

# صفحهٔ ورود پاسخ می‌دهد؟
curl -s -o /dev/null -w "%{http_code}\n" http://192.168.254.32:3022/login

# یک chunk JS (نمونه) را مستقیم بگیر — باید ۲۰۰ باشد، نه ۴۰۴
# نام chunk را از HTML صفحهٔ ورود بگیر (script src)
curl -s -o /dev/null -w "%{http_code}\n" http://192.168.254.32:3022/_next/static/chunks/...

# جریان ورود را با شمارهٔ تست امتحان کن (باید به مرحلهٔ رمز عبور برود)
```

نشانهٔ سالم بودن: chunkها ۲۰۰، فرم ورود با شمارهٔ موبایل به مرحلهٔ رمز عبور می‌رود، و در کنسول
مرورگر خطای `ChunkLoadError` نیست.

## ۶. اسکریپت کمکی

`apps/roshdaneh/scripts/start-prod.sh`:

```bash
#!/usr/bin/env bash
set -euo pipefail
APP_DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$APP_DIR"

# کشتن فقط پروسه‌ای که روی ۳۰۲۲ گوش می‌دهد (نه همهٔ next-serverها)
PID=""
if command -v lsof >/dev/null 2>&1; then PID=$(lsof -ti:3022 2>/dev/null | head -1 || true); fi
if [ -z "$PID" ]; then PID=$(ss -ltnp 2>/dev/null | grep ':3022' | sed -n 's/.*pid=\([0-9]\+\).*/\1/p' | head -1 || true); fi
if [ -n "$PID" ]; then
  echo "⚠️  پورت ۳۰۲۲ توسط PID $PID اشغال است — در حال توقف..."
  kill "$PID" 2>/dev/null || true
  for _ in 1 2 3 4 5 6 7 8 9 10; do kill -0 "$PID" 2>/dev/null || break; sleep 0.5; done
  kill -0 "$PID" 2>/dev/null && { echo "⚠️  PID $PID خارج نشد؛ اجباری..."; kill -9 "$PID" 2>/dev/null || true; sleep 0.5; }
fi
if ss -ltnp 2>/dev/null | grep -q ':3022'; then
  echo "❌ پورت ۳۰۲۲ هنوز اشغال است. PID را دستی بکش:" >&2
  ss -ltnp | grep 3022 >&2
  exit 1
fi

echo "✅ پورت ۳۰۲۲ خالی است. در حال start..."
exec env PORT=3022 HOSTNAME=192.168.254.32 npx next start
```

اسکریپت را executable کن:

```bash
chmod +x apps/roshdaneh/scripts/start-prod.sh
```

## ۷. اشتباهات رایج

| اشتباه | نتیجه | رفع |
|---|---|---|
| فراموش کردن kill پروسهٔ قدیمی | ChunkLoadError، ورود نمی‌رود | بخش ۳ |
| استفاده از `npm start` (standalone) | فایل‌های static ۴۰۴ | بخش ۴ (next start) |
| `HOSTNAME=127.0.0.1` | فقط localhost می‌رسد، کاربران شبکه نمی‌رسند | `HOSTNAME=192.168.254.32` |
| `NEXTAUTH_URL` ناهماهنگ با آدرس واقعی | خطای CSRF/callback | `NEXTAUTH_URL=http://192.168.254.32:3022` |
| start بدون build پس از تغییر کد | کد قدیمی اجرا می‌شود | اول `npm run build` |
| دو instance همزمان | تداخل پورت / رفتار نامشخص | فقط یکی |

## ۸. جمع‌بندی یک‌خطی

> **build → kill stale on 3022 → `PORT=3022 HOSTNAME=192.168.254.32 npx next start` → verify chunks 200 and login flow.**

هر بار rebuild، پروسهٔ قدیمی را بکش و سرور را از نو start کن (stale process → chunk 404 → login نمی‌رود).
