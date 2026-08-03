# Onboarding Uzify — معماری

## نقشه‌ی کلی

```
کاربر ناشناس
   │
   ▼
uzify.ir  (apps/onboarding-uzify — استاتیک/ISR، بدون auth، بدون DB)
   │  مارکتینگ → ثبت‌نام → انتخاب نوع سایت → اطلاعات اولیه
   │
   │  fetch مستقیم به API های موجود aatilis-panel (cross-origin)
   ▼
panel.uzify.ir  (apps/aatilis-panel — همون کدی که الان هست، فقط دامنه عوض شده)
   │  POST /api/auth/signup یا /api/auth/register
   │  POST /api/sites
   │
   ▼
پس از موفقیت → redirect کاربر به panel.uzify.ir/signin (یا لینک ورود یک‌بارمصرف)
   برای مدیریت مستمر (فایل‌منیجر، بک‌آپ، DB manager، ...)
```

**نکته‌ی کلیدی:** `onboarding-uzify` هیچ backend/دیتابیس اختصاصی ندارد. فقط یک فرانت‌اند جلوی همان endpointهای `aatilis-panel` است.

## چرا نه `app.uzify.ir`

زیردامنه‌ی `panel.uzify.ir` انتخاب شد (نه `app.uzify.ir`) چون در آینده یک اپ اندروید مستقل Uzify خواهیم داشت؛ «اپ» در مکالمه‌ی روزمره یعنی همون اپ موبایل، و همنام‌بودن با ساب‌دامین داشبورد وب باعث ابهام در پشتیبانی/مستندات می‌شود. `panel.uzify.ir` هم دقیقاً منطبق با ماهیت واقعی محصول است (پنل هاستینگ)، هم با نام‌گذاری قبلی (`panel.aatilis.ir`) هم‌خوان.

## مسئله‌ی CORS (چون دو ساب‌دامین جدا هستند)

چون `uzify.ir` و `panel.uzify.ir` دو origin متفاوتند، هر `fetch` از onboarding به API های پنل کراس-اوریجینه. راه‌حل:

### الگوی مرجع: shaback (`~/projects/shaback`)

shaback (FastAPI backend + Next.js frontend) این مسئله رو با CORS در دو لایه حل کرده — دقیقاً همون الگویی که اینجا هم دنبال می‌کنیم:

1. **سطح backend (معادل ما: API routes خود aatilis-panel)** — `CORSMiddleware` با `allow_origins` صریح (نه `*`)، `allow_credentials=True` (چون session cookie رد و بدل می‌شه)، شامل همه‌ی دامنه‌های production + dev:
   ```python
   allowed_origins = [
       "http://localhost:3000", "http://127.0.0.1:3000",
       "https://shaback.ir", "https://www.shaback.ir", "https://api.shaback.ir",
       "https://nightly.shaback.ir", "https://api.nightly.shaback.ir",
   ]
   app.add_middleware(CORSMiddleware, allow_origins=allowed_origins,
                       allow_credentials=True, allow_methods=["*"], allow_headers=["*"])
   ```
2. **سطح MinIO/Storage (اگر لازم شد)** — CORS روی خود bucket ست می‌شه (`minio-cors.json`/`.xml`، اعمال با `mc` یا اسکریپت AWS SigV4 دستی)، **به‌علاوه** یک لایه‌ی نگین‌ایکس جلوی MinIO که هدرهای CORS رو هم دستی اضافه می‌کنه (`Access-Control-Allow-Origin: $http_origin`) — یعنی belt-and-suspenders، چون گاهی CORS سطح bucket به‌تنهایی کافی نبوده. **onboarding-uzify فعلاً نیازی به MinIO مستقیم نداره** (آپلود فایل از سمت onboarding معنا نداره)، پس این لایه فقط اگر بعداً feature‌ای اضافه شد که نیاز به آپلود مستقیم از onboarding داشت لازم می‌شه.

### پیاده‌سازی برای aatilis-panel (Next.js API routes)

aatilis-panel به‌جای FastAPI middleware، باید در `middleware.ts` (یا per-route) هدرهای CORS رو ست کنه، فقط برای endpointهایی که onboarding واقعاً صداشون می‌زنه:

- `POST /api/auth/signup` / `/api/auth/register`
- `POST /api/sites`
- هر endpoint عمومی دیگه (مثلاً `/api/public/stats` برای گزارش‌های لندینگ، اگر ساخته شد)

الگو: allowlist صریح از origin ها (`https://uzify.ir`, و در dev `http://localhost:<port onboarding>`), `Access-Control-Allow-Credentials: true`, و پاسخ به preflight (`OPTIONS`). **هرگز `Access-Control-Allow-Origin: *`** چون credentials رد و بدل می‌شه (مرورگر با `*` + `credentials` رو رد می‌کنه هم، پس به‌هرحال باید صریح باشه).

## Session Handoff

چون cookie های NextAuth به یک domain خاص (`panel.uzify.ir`) گره خورده‌اند، امکان نداره سشن مستقیم توی `uzify.ir` ست بشه. بعد از signup موفق در onboarding:

- ساده‌ترین حالت: صرفاً redirect به `https://panel.uzify.ir/signin?email=...` — کاربر یک‌بار دیگه پسورد وارد می‌کنه (UX قابل قبول برای MVP).
- حالت بهتر (فاز بعد): یک token یک‌بارمصرف کوتاه‌عمر از aatilis-panel بگیریم (مثلاً `POST /api/auth/onboarding-handoff` که یک signed token برمی‌گردونه)، و onboarding به `https://panel.uzify.ir/api/auth/handoff?token=...` ریدایرکت کنه که سمت پنل session رو مستقیم می‌سازه. این باید به‌عنوان یک تسک جدا پیاده بشه، نه در MVP اول.

## تصمیم‌های فنی خلاصه

| تصمیم | چرا |
|-------|-----|
| بدون DB/Prisma schema اختصاصی | جلوگیری از دوباره‌کاری و ناهمگونی داده؛ aatilis-panel تنها منبع حقیقت |
| CORS با allowlist صریح، نه `*` | چون `credentials: true` لازمه (session cookie) |
| Handoff فاز اول = redirect ساده به `/signin` | سریع‌ترین راه برای MVP؛ token-based handoff بعداً |
| ساب‌دامین `panel.` نه `app.` | تداخل نام‌گذاری با اپ اندروید آینده |
