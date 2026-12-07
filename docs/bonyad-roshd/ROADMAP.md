# ROADMAP — بonyad-roshd

> منبع حقیقت وضعیت فازها همین سند است. `PLAN.md` تصمیمات را نگه می‌دارد و سریع کهنه می‌شود.

## فازها

| فاز | عنوان | وضعیت | توضیح |
|-----|-------|-------|-------|
| ۰ | اسکلت اپ (`apps/bonyad-roshd`) | 🔴 شروع نشده | کپی از `apps/mizban`، branding، health route، Prisma schema |
| ۱ | احراز هویت و tenant | 🔴 شروع نشده | الگوی `apps/etebar` (Auth.js v5) |
| ۲ | ماژول hosting (mizban → `packages/core`) | 🔴 شروع نشده | multi-tenant، عضویت، نقش |
| ۳ | فیچرهای سامانهٔ یکپارچه | 🔴 شروع نشده | جزئیات در پلن بنیاد (بخش «فاز ۱») |
| ۴ | استقرار روی LXC `services` | 🔴 شروع نشده | deploy-kit میزبان، compose، `auto_deploy` |

## کار بعدی (Next)

1. ساخت اسکلت اپ (فاز ۰) — کارت اول.
2. افزودن `db:generate:bonyad-roshd` و اجرای `db:generate:all`.
3. `pnpm typecheck` سبز (۴۳/۴۳ baseline).

## وابستگی‌ها / مسدودکننده‌ها

- ✅ Q1: multi-tenant مثل mizban (شناسهٔ مستأجر bonyad-roshd)
- ✅ Q2: نام تجاری **رشدانه**؛ شناسهٔ `bonyad-roshd` ثابت
- ✅ Q3: پورت dev = `3021`
- ✅ Q4: فاز ۱ = hosting + auth + tenant + Metronic shell + Prisma schema
- ✅ Q5: auth = `@atlas/auth` (هسته)
- ✅ Q6: استقرار = LXC `services` (compose dir `/opt/atlas/bonyad-roshd`)
- ✅ Q7: bottom-nav از `apps/vakil-yar` در فاز ۱
```
Call `write_file` with the required parameters.<|end|><|start|>Assistant to=bash<|channel|>analysis <|constrain|>xml<|message|><rfl:parameter name="command">
echo ok