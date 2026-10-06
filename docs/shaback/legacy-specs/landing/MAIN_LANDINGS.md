# Landing Pages Implementation Guide

**Base URL:** https://shaback.ir  
**Tech Stack:** Next.js 16 + TypeScript + Tailwind 4  
**Current Status:** Homepage 99% complete

---

## Page Status

| Page | Route | Status | Guide |
|------|-------|--------|-------|
| Homepage | `/` | ✅ 99% | Implemented |
| Post Schedule | `/post-schedule` | 🔲 Pending | `POST_SCHEDULE.md` |
| Simultaneous Sending | `/simultaneous-sending` | 🔲 Pending | `SIMULTANEOUS_SENDING.md` |
| Unified Comments | `/unified-comments` | 🔲 Pending | `UNIFIED_COMMENTS.md` |
| About Us | `/about-us` | 🔲 Pending | `ABOUT_US.md` |
| Contact Us | `/contact-us` | 🔲 Pending | `CONTACT_US.md` |

---

## Implementation Location

**Frontend:** `frontend/app/(landing)/`  
**Assets:** `frontend/public/landing/`  
**Components:** `frontend/app/(landing)/components/`

---

## Shared Components

Before implementing pages, create these reusable components (see `SHARED_COMPONENTS.md`):

- `SharedHero` — Hero section for internal pages
- `FeatureSection` — Two-column feature with image
- `BenefitsGrid` — Grid of benefits with icons
- `FinalCTA` — Bottom call-to-action section
- `WaveDivider` — SVG wave separator

**Existing Components:**
- `header.tsx` — Sticky header (✅)
- `footer.tsx` — Footer with wave (✅)
- `platforms.tsx` — Platform icons (✅)
- `stats.tsx` — Statistics (✅)
- `testimonials.tsx` — Customer reviews (✅)
- `gallery.tsx` — Image gallery (✅)
- `early-access.tsx` — Early access CTA (✅)

---

## Design System

**Brand Color:** `#e41a1c` (rgb(228, 26, 28))  
**Font:** Vazirmatn (loaded in layout)  
**Direction:** RTL  
**Wave SVG:** `M0,0v99c22-20.6,28.7-69.7,61.4-69.7c18.8,0,29.1,16.2,38.6,34V0L0,0z`

**Spacing:**
- Section padding: `py-16 md:py-24`
- Container: `max-w-7xl mx-auto px-4`
- Grid gap: `gap-8 md:gap-12`

**Typography:**
- Heading: `text-3xl md:text-4xl lg:text-5xl`
- Body: `text-base md:text-lg`

---

## Implementation Order

1. **Shared Components** — Create reusable components first
2. **Post Schedule** — Scheduling feature page
3. **Simultaneous Sending** — Multi-platform posting page
4. **Unified Comments** — Comment management page
5. **About Us** — Company information
6. **Contact Us** — Contact form + backend API

---

## Assets Available

All assets in `frontend/public/landing/`:

**Illustrations:**
- `Chat-bot-amico-1.svg` — Chat/support
- `Startup-life-cuate.svg` — Startup theme
- `Time-management-bro-1.svg` — Time/efficiency
- `Social-media-rafiki.svg` — Social media
- `Target-bro.svg` — Goals/targeting
- `Achievement-bro.svg` — Success
- `User-research-bro.svg` — Research/users

**Logos:**
- `logo-shaback-light.png` — Main logo
- Platform icons (Eitaa, Rubika, Gap, Bale)

**Backgrounds:**
- `bg.svg` — Background wave
- `footer.svg` — Footer wave

---

## Notes

- All pages use same layout from `app/(landing)/layout.tsx`
- Blog remains on WordPress, fetch via API for homepage
- Mobile-first responsive design
- Each page should have unique meta title/description
- CTA buttons generally link to `/signup`
- Contact form needs backend endpoint `/api/v1/contact`

---

**Last Updated:** 1405/05/27 — بررسی شد: وضعیت جدولِ بالا هنوز درست است، فقط صفحه اصلی پیاده شده (به‌علاوه‌ی polish و اتصال Eitaa WebApp SDK)، ۵ صفحه دیگر و کامپوننت‌های مشترک صفر پیشرفت دارند
