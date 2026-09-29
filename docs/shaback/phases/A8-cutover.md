# A8 — پروداکشن از اطلس و بازنشستگی فرانت قدیم

| | |
|---|---|
| **مدل** | Sonnet 5 · high |
| **پیش‌نیاز** | A7 ✅ · همهٔ هش‌های `git log <baseline>..HEAD -- frontend/` مخزن شبک در `PORT_LOG.md` با ستون «اطلس» پر |
| **خروجی** | `shaback.ir` از کانتینر `apps/shaback` سرو می‌شود؛ مسیر برگشت آماده |
| **مالکیت** | `docker/prod/Dockerfile` (فقط مسیر بدون DB) · `docker/docker-bake.hcl` (target `shaback`) · `docker-compose.prod.yml` (پروفایل `shaback`) · `scripts/deploy/*` (فقط اگر سؤال ۲ لازم کرد) · `AGENTS.md` (فهرست apps) · `docs/core/INDEX.md` (فهرست اپ‌ها) · `docs/shaback/{ROADMAP,COVERAGE}.md` · `docs/shaback/deployment/CUTOVER.md` |

---

## ۰ — اول از کاربر بپرس (AskUserQuestion)

1. **میزبان:** `apps/shaback` کجا اجرا شود؟ سرور فعلی شبک (LiteSpeed/aaPanel) · سرور on-prem اطلس · سرور دیگر؟ و پورت محلی prod (آزاد: 3015، 3019+ — `docker-compose.prod.yml` را چک کن).
2. **روش دیپلوی:** build روی سرور مقصد (مثل on-prem remote build) یا push به registry؟
3. **ترتیب:** اول `nightly.shaback.ir` و بعد `shaback.ir` (پیشنهاد) · مستقیم prod؟
4. **پنجرهٔ تغییر و معیار برگشت:** چه ساعتی؛ کانتینر فرانت قدیم چند روز متوقف‌ولی‌حذف‌نشده بماند؟
5. **مخزن شبک:** بعد از cutover، `frontend/` آنجا چه شود — حذف از compose/CI پروداکشن آنجا و README «بازنشسته، منتقل به atlas-platform/apps/shaback»؟ (حذف فایل‌ها: نه)

---

## ۱ — بخوان

`docs/shaback/PLAN.md` T2، T12 · `AGENTS.md` بخش Docker & Production · `docs/core/docker/DOCKER_BUILD_CHECKLIST.md` · `docs/core/ops/ONPREM_REMOTE_BUILD.md` (اگر سؤال ۲ = remote build)

---

## ۲ — کارت

**۱. Dockerfile بدون DB (T12):** در `docker/prod/Dockerfile` هر گام Prisma (`prisma generate --config=prisma.config.${PRISMA_APP}.ts`، `pnpm --filter=@atlas/database deploy`، `COPY … prisma/${PRISMA_APP}`) را با `PRISMA_APP=none` قابل رد شدن کن. رفتار بقیهٔ اپ‌ها **بایت‌به‌بایت** یکسان بماند.
اثبات: `scripts/deploy/turbo-build.sh mizban` قبل و بعد تغییر موفق.

**۲. `NEXT_PUBLIC_*` (T2):** در build کامپایل می‌شوند → build-arg در stage builder فقط وقتی مقدار داده شده؛ target `shaback` در `docker-bake.hcl` با `APP_NAME=shaback`، `PRISMA_APP=none` و آرگومان‌های `NEXT_PUBLIC_*` از env محیط build (nightly و prod ایمیج جدا).

**۳. compose prod:** پروفایل `shaback` در `docker-compose.prod.yml` (الگوی سرویس‌های دیگر همان فایل)، `127.0.0.1:<PORT>:3000`، healthcheck `/api/health`. متغیرهای runtime (`RECAPTCHA_SECRET_KEY`، Sentry) از `.env.production` سرور — ⚠️ هرگز `rsync --delete` به ریشهٔ prod.

**۴. nightly (اگر سؤال ۳):** دیپلوی → `SHABACK_E2E_BASE_URL=https://nightly.shaback.ir pnpm --filter @atlas/shaback e2e:smoke` → ردیف‌های ⛔ ایتا در COVERAGE را روی دستگاه واقعی (مینی‌اپ ایتا) تست و ستون A✔ را پر کن.

**۵. prod:** همان گام ۴ روی دامنهٔ اصلی؛ reverse proxy به کانتینر جدید؛ کانتینر قدیم `stop` (نه `rm`).
CORS: دامنه عوض نشده → تغییری در backend لازم نیست؛ اگر دامنه/پورت عوض شد، `FRONTEND_URL` backend.

**۶. رانبوک:** `docs/shaback/deployment/CUTOVER.md` — فرمان‌های دقیقی که اجرا شد، **فرمان برگشت** (proxy به کانتینر قدیم + `start`)، و خروجی e2e.

**۷. بستن:** `AGENTS.md` و `docs/core/INDEX.md` → `shaback` در فهرست اپ‌ها · `COVERAGE.md` هیچ A✔ خالی/⛔ حل‌نشده (یا دلیل پذیرفته‌شده توسط کاربر) · کار سؤال ۵ در مخزن شبک (کامیت همان‌جا).

---

## ۳ — شرط قبولی

- [ ] `curl -s https://shaback.ir/api/health` → `{"status":"ok","app":"shaback"}`
- [ ] `e2e:smoke` روی prod سبز
- [ ] ورود واقعی، ساخت پیش‌نویس و حذفش روی prod با حساب کاربر (نه e2e)
- [ ] مینی‌اپ ایتا روی گوشی: ورود، back button بومی، رنگ هدر
- [ ] فرمان برگشت یک بار روی nightly **واقعاً** اجرا و برگردانده شده
- [ ] `turbo-build.sh mizban` بعد از تغییر Dockerfile موفق

## ۴ — کامیت

```
feat(shaback): A8 — production cutover to atlas
```
