# B0 — لایه‌ها، `check:layers`، `@atlas/api-shaback`

| | |
|---|---|
| **مدل** | Sonnet 5 · high |
| **پیش‌نیاز** | A2 ✅ (موازی با A3–A6 مجاز — این فاز هیچ فایل `apps/shaback` را لمس نمی‌کند) |
| **خروجی** | لایه‌های `packages/features` و `packages/api` در workspace · `pnpm check:layers` · `@atlas/api-shaback` تولیدی و سبز |
| **مالکیت** | `pnpm-workspace.yaml` (دو glob) · `package.json` ریشه (`check:layers` + devDependency) · `.dependency-cruiser.cjs` · `packages/api/shaback/**` · `AGENTS.md` (بخش Project Structure) · ردیف B0 · در مخزن شبک: `backend/app/main.py` + فقط آرگومان `tags` در `backend/app/api/**` (طبق سؤال ۱) |

---

## ۰ — اول از کاربر بپرس (AskUserQuestion)

1. **operationId پایدار** نیاز به تغییر در `backend/app/main.py` مخزن شبک دارد (`generate_unique_id_function` + `tags` روی routerها). همین نشست در مخزن شبک کامیت کند؟ یا نام‌های پیش‌فرض FastAPI موقتاً پذیرفته شود؟ پیشنهاد: همین نشست، کامیت جدا در مخزن شبک.
2. **منبع `openapi.json`:** backend dev محلی (`http://localhost:8000/openapi.json`) یا nightly؟
3. اگر `check:layers` روی کد **موجود** تخلف یافت: فهرست allowlist با تاریخ و بدون رفع (پیشنهاد) · رفع در همین فاز؟

---

## ۱ — بخوان

`docs/core/architecture/FEATURE_PACKAGES.md` §۱ · `docs/core/architecture/API_CONTRACTS.md` (کامل) · `AGENTS.md` بخش «turbo prune only sees real dependencies»

---

## ۲ — کارت

**۱. workspace:** در `pnpm-workspace.yaml` به `packages:` اضافه کن: `'packages/features/*'` و `'packages/api/*'`. هیچ خط دیگری را تغییر نده. `pnpm install` روی هاست؛ خروجی `Scope: all N workspace projects` باید N را **فقط به‌اندازهٔ پکیج‌های جدید** بیشتر کند (`AGENTS.md` → Sanity check).

**۲. dependency-cruiser:** devDependency ریشه؛ `.dependency-cruiser.cjs` با چهار قاعدهٔ `forbidden`:

| name | from | to |
|---|---|---|
| `core-no-upper` | `^packages/core/` | `^packages/(features\|api)/` · `^apps/` |
| `features-no-backend` | `^packages/features/` | `^packages/api/` · `^apps/` |
| `api-leaf` | `^packages/api/` | `^packages/features/` · `^apps/` |
| `packages-no-app-alias` | `^packages/` | مسیرهای حل‌شده از `@/` |

اسکریپت ریشه: `"check:layers": "depcruise packages apps --config .dependency-cruiser.cjs"`. تخلف موجود → طبق سؤال ۳.

**۳. `packages/api/shaback`** — ساختار دقیق `API_CONTRACTS.md` §۳:
- `package.json`: `name: @atlas/api-shaback`، `main: ./src/index.ts`، devDependency `@hey-api/openapi-ts` با **نسخهٔ دقیق**، اسکریپت‌های `api:pull` · `api:gen` · `api:check` · `typecheck`
- `scripts/pull.mjs`: fetch از `SHABACK_OPENAPI_URL` → `JSON.stringify` با کلیدهای مرتب → `openapi.json`
- `openapi-ts.config.ts`: input `./openapi.json`، output `./src/generated`، پلاگین‌ها: `@hey-api/client-axios` · `@hey-api/typescript` · `@hey-api/sdk` · `zod` · `@tanstack/react-query`
- `src/client.ts`: **بدون** رفتار اپ — فقط `configureShabackClient({ baseURL, getToken, onUnauthorized, onPaymentRequired })` که interceptorها را روی instance axios کلاینت تولیدی ثبت می‌کند. رفتار واقعی (پاک کردن localStorage، redirect، toast 402) در B-phaseها از `apps/shaback/lib/axios.ts` به اپ wire می‌شود — این پکیج نمی‌داند.
- `api:check`: تولید در پوشهٔ موقت + `diff -r` با `src/generated` → exit 1 در اختلاف.

**۴. operationId (سؤال ۱):** در `backend/app/main.py` مخزن شبک (امروز ۲۴ از ۲۷ `APIRouter` تگ دارند؛ تگ‌ها فاصله و حرف بزرگ دارند مثل `"Support Tickets"`):
```python
import re
from fastapi.routing import APIRoute

def _operation_id(route: APIRoute) -> str:
    tag = re.sub(r"[^a-z0-9]+", "_", route.tags[0].lower()).strip("_") if route.tags else "root"
    return f"{tag}-{route.name}"

app = FastAPI(..., generate_unique_id_function=_operation_id)
```
سه router بدون تگ را پیدا کن (`grep -rn "APIRouter(" app/api | grep -v tags`) و `tags=[...]` بده. سپس **یکتایی** را اثبات کن:
```bash
curl -s localhost:8000/openapi.json | jq -r '.paths[][]?.operationId' | sort | uniq -d   # خروجی خالی
```
تکراری → نام تابع endpoint را در همان router عوض نکن؛ به کاربر گزارش بده (تغییر نام تابع پایتون خارج از این فاز است).
کامیت در **مخزن شبک**: `feat(api): stable OpenAPI operation ids for client generation`.

**۵. `AGENTS.md`:** در درخت Project Structure دو ردیف `packages/features/` و `packages/api/` با یک خط توضیح و لینک به `docs/core/architecture/FEATURE_PACKAGES.md` و `API_CONTRACTS.md`.

---

## ۳ — شرط قبولی

```bash
pnpm check:layers                                          # سبز (یا فقط allowlist سؤال ۳)
pnpm --filter @atlas/api-shaback api:pull && pnpm --filter @atlas/api-shaback api:gen
pnpm --filter @atlas/api-shaback api:check                  # سبز
pnpm --filter @atlas/api-shaback typecheck                  # سبز
grep -rn "PUBLISHED" packages/api/shaback/src/generated | head -3   # enum PostStatus با مقادیر UPPERCASE تولید شده (T11)
git diff --stat pnpm-workspace.yaml                          # فقط ۲ خط
```
- [ ] یک اسکریپت یک‌بارمصرف (کامیت نشود) با SDK تولیدی `GET /api/v1/users/me/access` را با توکن dev صدا بزند و پاسخ تایپ‌شده بگیرد — خروجی در گزارش

## ۴ — کامیت

```
feat(platform): B0 — feature/api package layers and generated shaback client
```
کامیت دوم در مخزن شبک (کارت ۴) جدا.
