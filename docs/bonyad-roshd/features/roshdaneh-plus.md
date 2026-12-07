# رشدانه+ — مسیر رشد، باشگاه‌ها و جامعهٔ اعضا

> ماژول `رشدانه+` لایهٔ رشد و جامعهٔ اپ بنیاد/رشدانه است و روی همان پوستهٔ ماژول میزبان
> (`apps/mizban` → Metronic: سایدبار ثابت، هدر با breadcrumb و منوی کاربر، فوتر) اجرا می‌شود.

## مسیرها

| مسیر | توضیح |
|---|---|
| `/dashboard/growth` | ریدایرکت به نمای کلی |
| `/dashboard/growth/overview` | KPI رشد، مسیرهای من، ادامهٔ مسیر، پیوند با اکوسیستم |
| `/dashboard/growth/tracks` | فهرست مسیرهای رشد + ثبت‌نام |
| `/dashboard/growth/tracks/[slug]` | گام‌های مسیر، تیک‌زدن گام و امتیاز |
| `/dashboard/growth/clubs` | باشگاه‌ها، ظرفیت، عضویت/خروج |
| `/dashboard/growth/community` | اعضای سازمان، نقش، امتیاز رشد، باشگاه‌ها |

## مدل داده (Prisma — `packages/core/database/prisma/bonyad-roshd`)

- `GrowthTrack` / `GrowthStep`: مسیر و گام‌ها (امتیاز هر گام).
- `GrowthEnrollment` / `GrowthStepProgress`: ثبت‌نام کاربر و وضعیت هر گام.
- `GrowthClub` / `GrowthClubMember`: باشگاه‌های جامعه و عضویت.

همهٔ مدل‌ها tenant-scoped هستند (`organizationId` = شناسهٔ سازمان جاری از نشست).

## API

| مسیر | متد | کار |
|---|---|---|
| `/api/roshdaneh/tracks` | GET / POST | فهرست مسیرها / ثبت‌نام (`trackId`) |
| `/api/roshdaneh/steps/[id]` | PATCH | تغییر وضعیت گام (`completed`) |
| `/api/roshdaneh/clubs` | GET | فهرست باشگاه‌ها |
| `/api/roshdaneh/clubs/[id]` | POST / DELETE | عضویت / خروج |

شناسهٔ سازمان و کاربر فقط از session خوانده می‌شود (`lib/roshdaneh/scope.ts`)؛ هیچ شناسه‌ای از
بدنهٔ درخواست به‌عنوان tenant پذیرفته نمی‌شود.

## پیوند با اکوسیستم

نمای کلی رشدانه+ از دادهٔ واقعی ماژول میزبان استفاده می‌کند: دورهٔ فعال، تعداد میهمانان و
خادمان، تعداد اعضای سازمان و وضعیت نظرسنجی. لینک‌های عمیق به
`/dashboard/hosting/overview`، `/dashboard/members` و باشگاه‌ها در همان صفحه قرار دارند.

## دموی توسعه

```bash
BONYAD_ROSHD_DATABASE_URL=postgresql://atlas:atlas@127.0.0.1:5432/bonyad_roshd_db \
BONYAD_ROSHD_SEED_PASSWORD=... \
tsx packages/core/database/prisma/bonyad-roshd/seed-roshdaneh.ts
# یا
pnpm --filter @atlas/database db:seed:roshdaneh
```

این seed فقط برای محیط توسعه است: کاتالوگ سه مسیر و چهار باشگاه، یک دورهٔ فعال نمایشی،
چند میهمان/خادم و کاربر نمایشی `09120000000` را idempotent می‌سازد.
