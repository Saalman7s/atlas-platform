# Simultaneous Sending Page Implementation

**Route:** `/simultaneous-sending`  
**Status:** Not implemented  
**Reference:** `downloads/homepage/shaback.ir/simultaneous-sending/index.html`

## Page Structure

### Hero Section
- Background: Brand red gradient
- Icon: 📡 (satellite emoji)
- Title: "ارسال همزمان"
- Subtitle: "یک بار بنویس، همه‌جا منتشر کن"
- Description: Explain cross-platform posting
- CTA Button: "شروع رایگان" → `/signup`

### Section 1: Multi-Platform Publishing
**Number:** 01.  
**Title:** "یک پست، چند پلتفرم"  
**Content:** Publish to Eitaa, Rubika, Gap, Bale simultaneously  
**Image:** Multi-device or network illustration  
**Platforms Grid:** Show 4 platform logos with checkmarks

### Section 2: Time Efficiency
**Number:** 02.  
**Title:** "صرفه‌جویی در زمان و تلاش"  
**Content:** Reduce repetitive posting work  
**Image:** Time/efficiency illustration (e.g., `Time-management-bro-1.svg`)

### Section 3: Benefits Grid
**Layout:** 3 columns

Benefits:
- ⚡ **انتشار سریع:** Post to all platforms in one click
- 🎯 **دسترسی گسترده:** Reach wider audience
- 📊 **مدیریت متمرکز:** Manage all platforms from one dashboard
- ✅ **یکنواختی پیام:** Consistent message across platforms
- 🔄 **همگام‌سازی خودکار:** Automatic synchronization
- 💡 **افزایش بهره‌وری:** Focus on content, not distribution

### Section 4: Supported Platforms
**Layout:** Platform cards with icons

- **ایتا (Eitaa):** Full support for channels and groups
- **روبیکا (Rubika):** Channels and groups
- **گپ (Gap):** Channels and groups
- **بله (Bale):** Channels and groups

### Final CTA
- Title: "آماده برای ارسال همزمان؟"
- Subtitle: "همین الان شروع کن"
- Button: "شروع رایگان" → `/signup`

## Components to Create

```tsx
// app/(landing)/simultaneous-sending/page.tsx
export default function SimultaneousSendingPage() {
  return (
    <>
      <HeroSection />
      <MultiPlatformSection />
      <TimeEfficiencySection />
      <BenefitsGrid />
      <SupportedPlatforms />
      <FinalCTA />
    </>
  );
}
```

## Assets Required

**Existing:**
- Platform logos (Eitaa, Rubika, Gap, Bale)
- `/landing/Time-management-bro-1.svg`
- `/landing/Social-media-rafiki.svg`

**Reusable:**
- Platform icons from main page
- Wave dividers

## Styling Notes

- Brand color: `#e41a1c`
- Platform cards with hover effects
- Animated checkmarks on benefits
- Responsive grid layout
- RTL direction
