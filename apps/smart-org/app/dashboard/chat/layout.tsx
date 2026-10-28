// کارت ۵۲ — قابِ مسیرِ کارگاه.
//
// `components/layouts/dashboard-layout.tsx` با `isWorkshopRoute(pathname)`
// تصمیم می‌گیرد که این زیردرخت پوسته‌ی دمو۱ (سایدبار + هدر) را **نگیرد**.
// این فایل همان تصمیم را از سمتِ مسیر تضمین می‌کند: `/dashboard/chat/**` هر
// چه زیرش بیاید در یک ستونِ تمام‌ارتفاعِ `min-h-0` می‌نشیند، پس ستون‌های
// کارگاه (ریل / رشته / پنل) خودشان اسکرول می‌گیرند و صفحه اسکرول نمی‌خورد.
//
// 🔴 اینجا route group نیست و نباید بشود: `app/dashboard/layout.tsx` روی هر
// route group ی هم می‌نشیند، پس گروه‌بندی پوسته را عوض نمی‌کند.
export default function ChatWorkshopLayout({ children }: { children: React.ReactNode }) {
  return <div className="flex min-h-0 w-full grow flex-col">{children}</div>
}
