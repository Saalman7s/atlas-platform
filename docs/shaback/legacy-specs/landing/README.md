# Landing Pages Documentation

## Overview

Landing pages for Shaback.ir, migrating from WordPress to React/Next.js with custom theme.

## Status (به‌روزرسانی: 1405/06/19)

**Completed:**
- ✅ Homepage (`/`) — کامل شده، شامل polish (wave SVG، early-access countdown) و اتصال Eitaa WebApp SDK.
- ✅ کامپوننت‌های مشترک (`SharedHero`, `FeatureSection`, `BenefitsGrid`, `FinalCTA`, `WaveDivider`, و `PlatformGrid` اضافه) — ساخته شدند؛ `hero.tsx`, `footer.tsx`, `early-access.tsx` روی `WaveDivider` بازسازی شدند تا موج‌های تکراری حذف شوند (بدون تغییر ظاهری، خروجی پیکسل به پیکسل یکسان مانده).
- ✅ Post Schedule (`/post-schedule`)
- ✅ Simultaneous Sending (`/simultaneous-sending`)
- ✅ Unified Comments (`/unified-comments`)
- ✅ About Us (`/about-us`)
- ✅ Contact Us (`/contact-us`) — فرم متصل به `POST /api/v1/contact` (`backend/app/api/contact.py`). پیام‌ها ابتدا در جدول `contact_messages` (دیتابیس support) ذخیره می‌شوند، سپس best-effort به همان صف Chatwoot که تیم پشتیبانی هر روز باهاش کار می‌کند سینک می‌شوند (`ChatwootService.create_conversation_for_contact_form`). Rate limit روی IP و ایمیل (Redis)، honeypot field، و اعتبارسنجی کامل ورودی اضافه شده.

**Behind Eitaa's back button:** صفحه اصلی (`/`) دکمه بازگشت ایتا را force-hide می‌کند (چون ریشه است)؛ ۵ صفحه داخلی این کار را نمی‌کنند — دکمه بازگشت طبیعی نمایش داده می‌شود (`layout.tsx` این تصمیم را بر اساس `pathname` می‌گیرد).

## Implementation Guides

- `POST_SCHEDULE.md` — Post scheduling page
- `SIMULTANEOUS_SENDING.md` — Multi-platform posting page
- `UNIFIED_COMMENTS.md` — Unified inbox page
- `ABOUT_US.md` — Company info page
- `CONTACT_US.md` — Contact form page
- `SHARED_COMPONENTS.md` — Reusable components

## Assets Location

**Frontend Assets:** `frontend/public/landing/`

**Key Files:**
- SVG illustrations (e.g., `Chat-bot-amico-1.svg`, `Startup-life-cuate.svg`)
- Logos: `logo-shaback-light.png`
- Wave SVG: `bg.svg`, `footer.svg`
- Platform icons

## Design System

**Brand Color:** `#e41a1c` (rgb(228, 26, 28))
**Font:** Vazirmatn
**Direction:** RTL
**Wave SVG Path:** `M0,0v99c22-20.6,28.7-69.7,61.4-69.7c18.8,0,29.1,16.2,38.6,34V0L0,0z` (پیاده‌شده به شکل دو مسیر `top`/`bottom` در `components/wave-divider.tsx`)

## Current Implementation

**Location:** `frontend/app/(landing)/`

**Structure:**
```
app/(landing)/
├── layout.tsx                      — Layout with header/footer + per-route back-button behaviour
├── page.tsx                        — Homepage
├── components/
│   ├── header.tsx, footer.tsx, hero.tsx, features.tsx, platforms.tsx,
│   │   gallery.tsx, stats.tsx, testimonials.tsx, early-access.tsx,
│   │   eitaa-cta.tsx, auth-redirect.tsx        — homepage sections
│   └── shared-hero.tsx, feature-section.tsx, benefits-grid.tsx,
│       final-cta.tsx, wave-divider.tsx, platform-grid.tsx   — shared components
├── post-schedule/{page.tsx, components/}
├── simultaneous-sending/{page.tsx, components/}
├── unified-comments/{page.tsx, components/}
├── about-us/{page.tsx, components/}
└── contact-us/{page.tsx, components/}          — includes contact-form.tsx (client, calls the API)
```

**Backend:** `backend/app/api/contact.py`, `backend/app/schemas/contact.py`,
`backend/app/services/support/contact_service.py`, `backend/app/models/contact_message.py`,
migration `backend/alembic_support/versions/007_add_contact_messages.py`.

## Notes

- Old WordPress site downloaded in `downloads/` folder (can be removed after migration) — the `downloads/homepage/shaback.ir/*.html` references in the per-page docs no longer exist in this repo; the markdown specs were the source of truth for this build.
- Blog will remain on WordPress, fetch latest posts via API for homepage.
- All pages use consistent layout, wave dividers, and brand colors.
- Mobile-first responsive design; verified at 375px/768px/1280px.
- i18n: landing pages hardcode Persian text directly (no `useTranslation`), consistent with the existing homepage components.
