# About Us Page Implementation

**Route:** `/about-us`  
**Status:** Not implemented  
**Reference:** `downloads/homepage/shaback.ir/about-us.html`

## Page Structure

### Hero Section
- Background: Brand red gradient
- Icon: 🏢 (building emoji)
- Title: "درباره ما"
- Subtitle: "تیمی که شبک را ساخت"
- Description: Brief company introduction

### Section 1: Our Story
**Number:** 01.  
**Title:** "داستان ما"  
**Content:** 
- Why we built Shaback
- Problem we're solving
- Vision for Iranian social media management

**Text:** "ما شبک را ساختیم چون ابزارهای موجود برای مدیریت شبکه‌های اجتماعی ایرانی ناکارآمد بودن. خواستیم چیزی بسازیم که واقعاً کار کنه."

### Section 2: Mission & Vision
**Number:** 02.  
**Title:** "ماموریت و چشم‌انداز"

**Mission:**
- Empower Iranian content creators and businesses
- Provide professional social media management tools
- Support Iranian platforms

**Vision:**
- Become #1 social media management tool for Iranian platforms
- Help businesses grow their online presence
- Build a complete ecosystem for digital marketing

### Section 3: Our Values
**Layout:** 3 columns

Values:
- 🎯 **کیفیت:** Quality products and support
- 💡 **نوآوری:** Continuous innovation
- 🤝 **اعتماد:** Trust and transparency
- 🚀 **رشد:** Growth mindset
- 🇮🇷 **بومی:** Built for Iranian market
- ⚡ **سرعت:** Fast development and support

### Section 4: Team (Optional)
**Layout:** Grid of team member cards

- Profile photos
- Name and role
- Brief bio
- Social links

**Note:** Can start with "تیم ما" text without showing individual members initially

### Section 5: Contact/CTA
- Title: "می‌خوای بیشتر بدونی؟"
- Button: "تماس با ما" → `/contact-us`
- Button: "شروع رایگان" → `/signup`

## Components to Create

```tsx
// app/(landing)/about-us/page.tsx
export default function AboutUsPage() {
  return (
    <>
      <HeroSection />
      <OurStorySection />
      <MissionVisionSection />
      <OurValuesGrid />
      <ContactCTA />
    </>
  );
}
```

## Assets Required

**Existing:**
- `/landing/User-research-bro.svg`
- `/landing/Target-bro.svg`
- `/landing/Achievement-bro.svg`
- Team photos (if available)

## Styling Notes

- Brand color: `#e41a1c`
- Professional yet friendly tone
- Large text sections with good readability
- Optional team photos in circular frames
- RTL direction
