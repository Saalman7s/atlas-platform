# Docker Root Container Isolation

## مشکل

در یک monorepo که چند container داریم، برخی containerها نیاز دارند به عنوان `root` اجرا شوند (مثل containerهایی که از image پایه‌ای استفاده می‌کنند که فرض می‌کند root است). اگر این containerها همان `./node_modules` host را mount کنند، فایل‌های نوشته‌شده توسط container root-owned می‌شوند و `pnpm install` روی host (که به عنوان user معمولی اجرا می‌شه) شکست می‌خوره:

```
[EACCES] EACCES: permission denied, chmod '/app/node_modules/.pnpm/...'
```

### چرا اتفاق می‌افته؟

وقتی pnpm در container root اجرا می‌شه (از طریق `turbo run build` که `runDepsStatusCheck` را trigger می‌کنه)، فایل‌هایی مثل `node_modules/.bin` و `node_modules/.pnpm` را با مالکیت `root:root` می‌سازه. host user (مثلاً UID 1000) نمی‌تونه این فایل‌ها را `chmod` یا تغییر بده.

## راه‌حل: Named Volume جداگانه

containerهایی که به عنوان root اجرا می‌شن باید **named volume** جداگانه برای `node_modules` داشته باشن، نه bind mount از host:

```yaml
# docker-compose.dev.yml

services:
  ai-print-api:
    image: atlas-core:dev        # image که root را فرض می‌کنه
    # بدون user: "1000:1000"     # باید root بمونه
    volumes:
      - ai_print_api_node_modules:/app/node_modules   # ✓ named volume جدا
      - ./packages:/app/packages:delegated
      - ./pnpm-lock.yaml:/app/pnpm-lock.yaml:ro
      # ...
    command:
      - bash
      - -lc
      - |
        pnpm install --frozen-lockfile && \   # ← داخل named volume نصب می‌کنه
        ...

  frontend-app:
    user: "1000:1000"
    volumes:
      - ./node_modules:/app/node_modules   # ✓ host bind mount برای user 1000
      # ...

volumes:
  ai_print_api_node_modules:   # ← named volume تعریف می‌شه
```

### مزایا

- container root هر چقدر هم پکیج نصب کنه، هیچ‌وقت host `node_modules` را لمس نمی‌کنه
- containerهای frontend (user 1000) همچنان از host `node_modules` استفاده می‌کنن
- named volume بین restart‌ها باقی می‌مونه، پس `pnpm install` فقط در cold start (یا تغییر lockfile) کند است

### معایب

- cold start اولیه کندتر است (باید داخل named volume نصب بشه)
- وقتی `pnpm-lock.yaml` تغییر می‌کنه، named volume باید recreate بشه:
  ```bash
  docker volume rm atlas-dev_ai_print_api_node_modules
  docker compose -f docker-compose.dev.yml up -d ai-print-api
  ```

## قانون کلی: چه containerی باید user: "1000:1000" داشته باشه؟

| container | اجرا به عنوان | دلیل |
|-----------|--------------|------|
| Next.js apps (etebar, payroll, ai-print, aatilis-panel) | `1000:1000` | bind mount از host، باید همان user باشه |
| `core` (healthcheck container) | `1000:1000` | فقط می‌خونه، نمی‌نویسه |
| `ai-print-api` (atlas-core:dev image) | root (پیش‌فرض) | image برای root طراحی شده، node_modules جداست |

## ریکاوری وقتی node_modules خراب شد

اگر به هر دلیلی container root به host `node_modules` نوشت:

```bash
# ۱. containerهای مشکل‌ساز را stop کن
docker stop atlas-ai-print-api-dev

# ۲. همه node_modules (شامل nested در packages/) را fix کن
sudo find . -name "node_modules" -maxdepth 6 -type d -exec chown -R 1000:1000 {} + 2>/dev/null || true
sudo chown -R 1000:1000 node_modules

# ۳. پنم را force-install کن
pnpm install --force

# ۴. containerها را restart کن
docker compose -f docker-compose.dev.yml up -d
```

## ارتباط با `user: "1000:1000"`

برای containerهایی که باید user 1000 باشن، باید چند چیز را هم درست کرد:

1. **Named volumes برای `.next` cache ندارند** - named volumes در Docker با root initialize می‌شن. وقتی container با user 1000 شروع می‌کنه، نمی‌تونه به volume بنویسه. راه‌حل: از bind mount استفاده کن (`.next` مستقیم روی host mount میشه).

2. **`pnpm-lock.yaml` و `package.json` باید `:ro` باشن** - این فایل‌ها فقط read-only mount می‌شن تا container نتونه تغییرشون بده.

3. **بعد از تغییر `package.json` یا `pnpm-workspace.yaml`**: حتماً روی host `pnpm install` بزن تا lockfile sync بمونه.

## `/app` عمداً root-owned است — دست نزنید

در همه‌ی کانتینرهای dev، `/app` مالکش root است (`drwxr-xr-x root root`) چون از `WORKDIR /app`
در `docker/core/Dockerfile` ساخته می‌شود، ولی پروسه با uid 1000 اجرا می‌شود. این باعث می‌شود
`pnpm exec`/`pnpm run` با `[EACCES] ... open '/app/_tmp_...'` بشکند.

این یک باگ نیست که «درستش کنیم». اگر `/app` را chown کنیم، خطا عوض می‌شود به
`[ERR_PNPM_ABORTED_REMOVE_MODULES_DIR_NO_TTY]` — یعنی pnpm داشت `node_modules` مشترکِ
bind-mount شده را **پاک** می‌کرد، چون `node_modules/.modules.yaml` رجیستری و store هاست را
ثبت کرده و با `docker/.npmrc` کانتینر نمی‌خواند. در سرویس‌های دارای `CI: "true"`
(`ai-print-api`، `kalapix-api`، `kalapix-worker`) حتی همان گاردِ TTY هم نیست و حذف بی‌صدا
انجام می‌شد.

پس root-owned بودن `/app` تنها چیزی است که این حذف را متوقف می‌کند. داخل کانتینر dev همیشه
باینری را مستقیم صدا بزنید (`/app/node_modules/.bin/prisma`, `/app/node_modules/.bin/tsx`).
تحلیل کامل: `docs/core/DATABASE_MIGRATIONS.md` بخش «چرا داخل کانتینرهای dev هیچ دستور
`pnpm`ـیِ workspace-aware اجرا نمی‌کنیم».
