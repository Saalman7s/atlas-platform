// تصمیم سعید ۱۴۰۵/۰۸/۱۴: پوسته‌ی اصلی (Demo1Shell با سایدبار و هدر) همه‌جا.
//
// این فایل ناحیه‌ی محتوای demo1 را برای کارگاه چت قالب می‌دهد:
//   • `-mt-5`           — `pt-5` ی `<main>` در `Demo1Shell` را خنثی می‌کند تا
//                         چت از لبه‌ی پایینِ هدر شروع شود نه ۲۰px پایین‌تر.
//   • `height: calc(…)` — ارتفاع دقیق = viewport منهای ارتفاعِ هدر (متغیر CSS
//                         `--header-height` روی body از طریق کلاسِ `.demo1`
//                         تعریف شده: ۷۰px روی دسکتاپ، ۶۰px روی موبایل <lg).
//   • `overflow-hidden` — مانع اسکرول دوگانه می‌شود؛ ستون‌های داخلی
//                         (`WorkspaceShell`) هر کدام اسکرول خودشان را دارند.
//
// 🔴 اینجا route group نیست و نباید بشود: `app/dashboard/layout.tsx` روی هر
// route group هم می‌نشیند، پس گروه‌بندی پوسته را عوض نمی‌کند.
export default function ChatWorkshopLayout({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="-mt-5 flex w-full min-w-0 max-w-full flex-col overflow-hidden"
      style={{ height: 'calc(100dvh - var(--header-height, 70px))' }}
    >
      {children}
    </div>
  )
}
