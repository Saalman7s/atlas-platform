# Shared Landing Components

**Purpose:** Reusable components across all landing pages

## Components

### 1. SharedHero
**File:** `frontend/app/(landing)/components/shared-hero.tsx`

**Props:**
```tsx
interface SharedHeroProps {
  icon?: string;           // Emoji icon (optional)
  title: string;           // Main title
  subtitle?: string;       // Optional subtitle
  description?: string;    // Optional description
  ctaText?: string;        // CTA button text (default: "شروع رایگان")
  ctaLink?: string;        // CTA button link (default: "/signup")
}
```

**Usage:**
```tsx
<SharedHero
  icon="⏱️"
  title="زمان‌بندی انتشار"
  subtitle="ابزاری ساده و قدرتمند"
  description="برنامه‌ریزی و انتشار خودکار محتوا"
  ctaText="شروع رایگان"
  ctaLink="/signup"
/>
```

**Styling:**
- Brand red gradient background
- Wave SVG at bottom
- Centered text (RTL)
- Responsive padding

### 2. FeatureSection
**File:** `frontend/app/(landing)/components/feature-section.tsx`

**Props:**
```tsx
interface FeatureSectionProps {
  number?: string;         // Section number (e.g., "01.")
  title: string;           // Section title
  content: string;         // Description text
  image: string;           // Image path from /landing
  imagePosition?: 'left' | 'right'; // Default: 'left'
  className?: string;
}
```

**Usage:**
```tsx
<FeatureSection
  number="01."
  title="ابزاری ساده و قدرتمند"
  content="توضیحات ویژگی..."
  image="/landing/Startup-life-cuate.svg"
  imagePosition="right"
/>
```

### 3. BenefitsGrid
**File:** `frontend/app/(landing)/components/benefits-grid.tsx`

**Props:**
```tsx
interface Benefit {
  icon: string;      // Emoji or icon
  title: string;     // Benefit title
  description: string;
}

interface BenefitsGridProps {
  benefits: Benefit[];
  columns?: 2 | 3;   // Default: 3
}
```

**Usage:**
```tsx
<BenefitsGrid
  columns={3}
  benefits={[
    {
      icon: "📅",
      title: "برنامه‌ریزی هوشمند",
      description: "زمان‌بندی دقیق پست‌ها"
    },
    // ...
  ]}
/>
```

### 4. FinalCTA
**File:** `frontend/app/(landing)/components/final-cta.tsx`

**Props:**
```tsx
interface FinalCTAProps {
  title: string;
  subtitle?: string;
  primaryText?: string;    // Default: "شروع رایگان"
  primaryLink?: string;    // Default: "/signup"
  secondaryText?: string;  // Optional second button
  secondaryLink?: string;
}
```

**Usage:**
```tsx
<FinalCTA
  title="آماده برای شروع؟"
  subtitle="همین الان ثبت‌نام کن"
  primaryText="شروع رایگان"
  primaryLink="/signup"
/>
```

### 5. WaveDivider
**File:** `frontend/app/(landing)/components/wave-divider.tsx`

**Props:**
```tsx
interface WaveDividerProps {
  position: 'top' | 'bottom';
  color?: string;          // Default: brand red
  flip?: boolean;          // Flip wave direction
}
```

**Usage:**
```tsx
<WaveDivider position="bottom" />
```

**SVG Path:**
```
M0,0v99c22-20.6,28.7-69.7,61.4-69.7c18.8,0,29.1,16.2,38.6,34V0L0,0z
```

## Layout Structure

All landing pages use same layout:

```tsx
// app/(landing)/layout.tsx
export default function LandingLayout({ children }) {
  return (
    <div dir="rtl" className="landing-layout">
      <LandingHeader />
      <main>{children}</main>
      <LandingFooter />
    </div>
  );
}
```

## Existing Components (Reusable)

From `frontend/app/(landing)/components/`:
- `header.tsx` — Sticky header with logo
- `footer.tsx` — Footer with wave divider
- `platforms.tsx` — Platform icons grid
- `stats.tsx` — Statistics display
- `testimonials.tsx` — Customer testimonials
- `gallery.tsx` — Image gallery
- `early-access.tsx` — Early access CTA with countdown

## Design System

**Colors:**
```css
--brand-red: #e41a1c;
--brand-red-rgb: 228, 26, 28;
```

**Spacing:**
- Section padding: `py-16 md:py-24`
- Container max-width: `max-w-7xl`
- Grid gap: `gap-8 md:gap-12`

**Typography:**
- Font: Vazirmatn (already loaded)
- Heading sizes: `text-3xl md:text-4xl lg:text-5xl`
- Body: `text-base md:text-lg`

**Responsive:**
- Mobile: Stack columns
- Tablet: 2 columns
- Desktop: 3 columns (or as specified)
