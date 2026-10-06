# Post Schedule Page Implementation

**Route:** `/post-schedule`  
**Status:** Not implemented  
**Reference:** `downloads/homepage/shaback.ir/post-schedule/index.html`

## Page Structure

### Hero Section
- Background: Brand red gradient
- Icon: ⏱️ (clock emoji)
- Title: "زمان‌بندی انتشار"
- Subtitle: "ابزاری ساده و قدرتمند برای برنامه‌ریزی انتشار محتوا"
- Description: Explain scheduling benefits
- CTA Button: "شروع رایگان" → `/signup`

### Section 1: Feature Overview (Two columns)
**Number:** 01.  
**Title:** "ابزاری ساده و قدرتمند برای برنامه‌ریزی انتشار محتوا"  
**Content:** Description of scheduling capability  
**Image:** `Startup-life-cuate.svg` (left side)

### Section 2: Platform Support (Two columns)
**Number:** 02.  
**Title:** "زمان‌بندی برای همه پلتفرم‌ها"  
**Content:** Schedule posts across all Iranian platforms  
**Image:** Platform illustration (right side)  
**Platforms:** Eitaa, Rubika, Gap, Bale icons

### Section 3: Benefits Grid
**Layout:** 2x2 or 3 columns

Benefits:
- 📅 **برنامه‌ریزی هوشمند:** Schedule posts for optimal times
- 🎯 **افزایش تعامل:** Publish when audience is most active
- ⚡ **صرفه‌جویی در زمان:** Set and forget
- 📊 **مدیریت آسان:** View and manage all scheduled posts

### Section 4: How It Works (Steps)
**Layout:** Vertical timeline or numbered steps

1. **ایجاد پست:** Create your content
2. **انتخاب زمان:** Choose date and time
3. **انتشار خودکار:** Post publishes automatically
4. **پیگیری نتایج:** Track performance

### Final CTA Section
- Background: Light gray or gradient
- Title: "آماده برنامه‌ریزی هستی؟"
- Button: "شروع رایگان" → `/signup`

## Components to Create

```tsx
// app/(landing)/post-schedule/page.tsx
export default function PostSchedulePage() {
  return (
    <>
      <HeroSection />
      <FeatureOverview />
      <PlatformSupport />
      <BenefitsGrid />
      <HowItWorks />
      <FinalCTA />
    </>
  );
}
```

## Assets Required

**Existing:**
- `/landing/Startup-life-cuate.svg` — Main illustration
- Platform icons (from main page)
- Brand colors

**New (if needed):**
- Calendar/schedule illustration
- Timeline graphics

## Styling Notes

- Use existing brand color: `#e41a1c`
- Two-column layout with responsive stacking
- Wave SVG dividers between sections
- Consistent spacing with main page
- RTL text direction
