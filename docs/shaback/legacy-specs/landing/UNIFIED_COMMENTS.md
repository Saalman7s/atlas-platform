# Unified Comments Page Implementation

**Route:** `/unified-comments`  
**Status:** Not implemented  
**Reference:** `downloads/homepage/shaback.ir/unifed-comments/index.html`

## Page Structure

### Hero Section
- Background: Brand red gradient
- Icon: 💬 (speech bubble emoji)
- Title: "نظرات مشترک"
- Subtitle: "مدیریت یکپارچه کامنت‌ها از همه پلتفرم‌ها"
- Description: Unified inbox for all platform comments
- CTA Button: "شروع رایگان" → `/signup`

### Section 1: Unified Inbox
**Number:** 01.  
**Title:** "همه کامنت‌ها در یک جا"  
**Content:** View and reply to comments from all platforms in one place  
**Image:** Inbox/dashboard illustration  
**Visual:** Mockup showing unified comment interface

### Section 2: Quick Response
**Number:** 02.  
**Title:** "پاسخ سریع و آسان"  
**Content:** Reply directly from dashboard without switching platforms  
**Image:** Communication illustration (e.g., `Chat-bot-amico-1.svg`)

### Section 3: Benefits Grid
**Layout:** 3 columns

Benefits:
- 💬 **صندوق ورودی واحد:** All comments in one inbox
- ⚡ **پاسخ سریع:** Reply instantly from dashboard
- 🔔 **اعلان‌های لحظه‌ای:** Real-time notifications
- 📊 **آمار تعامل:** Comment analytics and insights
- 🎯 **اولویت‌بندی:** Prioritize important comments
- ✅ **مدیریت کارآمد:** Never miss a comment

### Section 4: Features List
**Layout:** Icon + text list

- Filter by platform, channel, or date
- Search across all comments
- Mark as read/unread
- Archive conversations
- Quick reply templates
- Team collaboration (assign to team members)

### Final CTA
- Title: "آماده برای مدیریت بهتر کامنت‌ها؟"
- Subtitle: "تعامل با مخاطبانت را بهبود بده"
- Button: "شروع رایگان" → `/signup`

## Components to Create

```tsx
// app/(landing)/unified-comments/page.tsx
export default function UnifiedCommentsPage() {
  return (
    <>
      <HeroSection />
      <UnifiedInboxSection />
      <QuickResponseSection />
      <BenefitsGrid />
      <FeaturesList />
      <FinalCTA />
    </>
  );
}
```

## Assets Required

**Existing:**
- `/landing/Chat-bot-amico-1.svg`
- `/landing/Mobile-user-rafiki.svg`
- Comment/inbox icons

**New (optional):**
- Dashboard mockup screenshot
- Unified inbox illustration

## Styling Notes

- Brand color: `#e41a1c`
- Show mockup/screenshot of unified inbox
- Use speech bubble icons
- Responsive layout
- RTL direction
