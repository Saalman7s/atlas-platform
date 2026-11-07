// تصمیم سعید ۱۴۰۵/۰۸/۱۴: پوسته‌ی اصلی همه‌جا. SMO-M36/B: آن پوسته حالا Layout 4 است.
//
// این فایل ناحیه‌ی محتوای Layout 4 را برای کارگاه چت پر می‌کند. در Layout 4
// (`components/layouts/dashboard-layout.tsx`) مسیر چت قاب محتوایی دارد که
// ارتفاعش از خود چیدمان flex می‌آید (`h-dvh` روی ریشه، `min-h-0` تا پایین)،
// پس اینجا دیگر `calc(100dvh - var(--header-height))` و `-mt-5` لازم نیست —
// هر دو به هدر ثابت دمو۱ بسته بودند که روی دسکتاپ دیگر وجود ندارد.
//   • `min-h-0 grow`     — همه‌ی ارتفاع باقی‌مانده‌ی قاب را بگیر، نه بیشتر.
//   • `overflow-hidden`  — مانع اسکرول دوگانه؛ ستون‌های داخلی
//                          (`WorkspaceShell`) هر کدام اسکرول خودشان را دارند.
//
// 🔴 اینجا route group نیست و نباید بشود: `app/dashboard/layout.tsx` روی هر
// route group هم می‌نشیند، پس گروه‌بندی پوسته را عوض نمی‌کند.
export default function ChatWorkshopLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-0 w-full min-w-0 max-w-full grow flex-col overflow-hidden">
      {children}
    </div>
  )
}
