'use client'
// Source: vendor/metronic/metronic-tailwind-react-demos/app/components/layouts/demo4/components/sidebar-secondary.tsx
//       (9.3.4 — 9.5.0 ships no demo4 components/)
//       الگوی اپ: apps/smart-org/components/layouts/sidebar/sidebar.tsx (تابع `SidebarSecondary`)
//
// VKL-M11/3c (تصمیم سعید، اصلاحیه) — سایدبار مشکی demo1 همه‌جا، از جمله روی
// دستیار، سر جایش می‌ماند؛ روی روت دستیار فقط به حالتِ جمع‌شده‌ی خودِ demo1
// می‌رود (آیکون‌ها) و **این ستون دوم** کنارش اضافه می‌شود. هیچ چیزِ سایدبار
// demo1 عوض نشده.
//
// تفاوت‌های عمدی با upstream / سازمان هوشمند:
//  1) این ستون یک عنصر `fixed` مستقل است، نه فرزندِ یک ریشه‌ی مشترک با ستون
//     آیکونی (upstream هر دو ستون را داخل `sidebar.tsx` می‌گذارد، چون هر دو
//     مال خودش‌اند). این‌جا ستون اول همان سایدبار demo1 است و دست‌نخورده
//     می‌ماند، پس ستون دوم کنارش می‌نشیند:
//     `inset-inline-start: var(--sidebar-width)` — یعنی با جمع/باز شدن سایدبار
//     (کلید خودش هنوز کار می‌کند) خودش جابه‌جا می‌شود، بی هیچ عدد سخت‌کدی.
//  2) `z-10` (نه `z-20` ی سایدبار demo1): قاعده‌ی
//     `.demo1.sidebar-collapse .sidebar:hover { width: var(--sidebar-default-width) }`
//     ی demo1 باید بتواند موقع hover روی این ستون بیفتد، همان‌طور که روی محتوا می‌افتد.
//  3) `bg-muted` + `border-e border-input` — رنگِ ستون دومِ demo4 ی upstream
//     (آن‌جا از `bg-muted` ی <body> می‌آمد؛ بدنه‌ی این اپ demo1 است، پس رنگ
//     روی خودِ ستون نوشته شده).
//  4) جعبه‌ی `max-h-[calc(100vh-2rem)]` ی upstream به ستونِ flex با `min-h-0`
//     عوض شد تا فهرست داخلِ سرتیتر اسکرول شود و دکمه‌ی «گفت‌وگوی تازه» هیچ‌وقت
//     بالا نرود (همان تفاوتی که سازمان هوشمند هم دارد).
import { AssistantChats } from './assistant-chats'

/**
 * عرض ستون دوم. همان `--sidebar-default-width` ی demo1 (۲۸۰px،
 * `styles/metronic/demo1.css`) تا با سایدبارِ بازشده هم‌عرض باشد.
 * `dashboard-layout.tsx` و `header/header.tsx` همین عدد را در
 * `calc(var(--sidebar-width) + 280px)` برای جابه‌جایی قاب محتوا می‌خوانند.
 */
export const ASSISTANT_CHATS_WIDTH_PX = 280

export function AssistantChatsColumn() {
  return (
    <div className="fixed top-0 bottom-0 z-10 hidden w-[280px] shrink-0 items-stretch border-e border-input bg-muted transition-[inset-inline-start] duration-300 ease-[ease] lg:flex lg:start-(--sidebar-width)">
      <div className="flex min-h-0 min-w-0 grow flex-col ps-3.5 pe-1 my-5">
        <AssistantChats />
      </div>
    </div>
  )
}
