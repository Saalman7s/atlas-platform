# ورودهای dev — bazaar

> ⚠️ **این حساب‌ها فقط `localhost` dev هستند. هرگز روی هیچ سروری اجرا نشوند.**
> اسکریپت فیکسچر در هیچ `entrypoint` ای وصل نیست — فقط دستی اجرا می‌شود.
> `NEXTAUTH_SECRET` و کلیدهای API هیچ ربطی به این حساب‌ها ندارند و همچنان هرگز
> کامیت نمی‌شوند.

---

## جدول حساب‌های dev

| ایمیل | رمز | نقش | سازمان | `organizationId` | بهترین برای |
|---|---|---|---|---|---|
| `saeed@aaween.local` | `BazaarDev#1405` | `SUPER_ADMIN` | آوین | `f9cd248a-92cf-4594-9d56-eda52ffe7a48` | تست SUPER_ADMIN؛ آوین با ۳ دفتر و دوره‌های مالی |
| `faezeh@aaween.local` | `BazaarDev#1405` | `ADMIN` | آوین | `f9cd248a-92cf-4594-9d56-eda52ffe7a48` | تست ADMIN + دفاتر مالی و حسابداری (کارت‌های ۴/۵/۶) |
| `admin@sample.local` | `BazaarDev#1405` | `ADMIN` | لوازم‌التحریر نمونه | `80727180-0da7-48c8-bcf6-b1e34a90a013` | درخت ۳۶۴ سرفصل استاندارد ایران؛ تنها شاهد زنده ت۱۲ |
| `op-test@bazaar.local` | `BazaarDev#1405` | `OPERATOR` | آتیلیس | `abe11c06-8810-49a5-9d5d-c67f387e4bd3` | تست نقش OPERATOR (403، عدم دسترسی به accounting) |
| `admin@bazaar.aatilis.ir` | `BazaarDev#1405` | `SUPER_ADMIN` | آتیلیس | `abe11c06-8810-49a5-9d5d-c67f387e4bd3` | تست SUPER_ADMIN در آتیلیس |
| `admin-atilis@dev.local` | `BazaarDev#1405` | `ADMIN` | آتیلیس | `abe11c06-8810-49a5-9d5d-c67f387e4bd3` | تست ADMIN در سازمانی با صفر دفتر (اثبات ادعای ه کارت ۴) |

> ⚠️ شناسه‌های سازمان بالا با `psql` گرفته شدند (۱۴۰۵/۰۷/۰۶). اگر شک داری دوباره بگیر:
> ```bash
> docker compose -f docker-compose.dev.yml exec -T db psql -U atlas -d bazaar_db \
>   -c 'SELECT id, name, slug FROM "Organization" ORDER BY name;'
> ```

---

## قراردادهای ورود (دوباره کشف نکن)

| چیز | مقدار |
|---|---|
| provider | `password` (نه `credentials`) |
| فیلد ایمیل | **`identifier`** (نه `email`) |
| کوکی session | `next-auth.session-token` (نه `authjs.*`) |
| پورت | `3007` |

---

## اثبات ورود با `curl`

```bash
CSRF=$(curl -s -c /tmp/c.txt http://localhost:3007/api/auth/csrf \
  | sed 's/.*"csrfToken":"\([^"]*\)".*/\1/')
curl -s -D - -b /tmp/c.txt -c /tmp/c.txt -X POST \
  http://localhost:3007/api/auth/callback/password \
  --data-urlencode "csrfToken=$CSRF" \
  --data-urlencode "identifier=<ایمیل>" \
  --data-urlencode "password=BazaarDev#1405" \
  --data-urlencode "redirect=false" | grep -i set-cookie
```

موفق = `302` + هدر `set-cookie: next-auth.session-token=ey...`
شکست هم `302` می‌دهد ولی **بدون** آن کوکی — به کد وضعیت تنها اعتماد نکن.

---

## بازتولید فیکسچر

اگر یک حساب خراب شد یا رمزها از sync خارج شدند، این دستور idempotent است:

```bash
docker exec atlas-bazaar-dev bash -c \
  "cd /app/packages/core/database && \
   /app/node_modules/.bin/tsx prisma/bazaar/seed-dev-users.ts"
```

یا از روی هاست (اگر pnpm به رجیستری دسترسی داشت):
```bash
pnpm --filter @atlas/database db:seed-dev-users:bazaar
```

> فایل اسکریپت: `packages/core/database/prisma/bazaar/seed-dev-users.ts`
