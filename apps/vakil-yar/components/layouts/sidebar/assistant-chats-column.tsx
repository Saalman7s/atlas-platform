'use client'
// Source: vendor/metronic/metronic-tailwind-react-demos/app/components/layouts/demo4/components/sidebar-secondary.tsx
//       (9.3.4 — 9.5.0 ships no demo4 components/)
//       الگوی اپ: apps/smart-org/components/layouts/sidebar/sidebar.tsx (تابع `SidebarSecondary`
//       و همان شیوه‌ی تزریق CSS با یک <style> کنار خودِ کامپوننت)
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
//  2) جابه‌جایی قاب محتوا و هدر در همین فایل است، نه در پوسته: CSS ی demo1
//     (`styles/metronic/demo1.css` خطوط ۵۶–۶۲) `padding-inline-start` ی
//     `.wrapper` و `inset-inline-start` ی هدر را با `!important` از
//     `--sidebar-width` می‌نویسد. **دو بار اندازه‌گیری‌شده در تست مرورگر همین
//     کارت:** (الف) utility ی important ی Tailwind (`lg:ps-[calc(...)]!`) آن را
//     نمی‌برد و (ب) یک <style> ی **بی‌لایه** هم نمی‌برد — برای اعلان‌های
//     `!important` ترتیب لایه‌ها برعکس می‌شود و سبک‌های بی‌لایه (که در حالت
//     عادی آخر و برنده‌اند) در این ترتیبِ معکوس *پایین‌ترین* اولویت را دارند.
//     تنها راهِ درست: همان لایه‌ی `components` با specificity بالاتر — این
//     <style> خودش `@layer components { … }` می‌نویسد و انتخاب‌گرش
//     `.demo1.sidebar-fixed` ی demo1 را هم دارد به‌علاوه‌ی `:has(...)`.
//     رفتن سراغ `--sidebar-width` چاره نبود: همان متغیر عرضِ خودِ سایدبار هم
//     هست و سایدبار مشکی را پهن می‌کرد.
//     (reference_metronic_layout_gotchas — نسخه‌ی تکمیلی‌اش همین است.)
//  3) انتخاب‌گر `body:has([data-slot='assistant-chats-column'])`: تا وقتی ستون
//     در DOM است قاب جابه‌جا می‌شود و با ترک روت دستیار خودبه‌خود برمی‌گردد —
//     بی کلاس گذاشتن/برداشتن روی <body> و بی حالت اضافه در پوسته.
//  4) hover ی سایدبارِ جمع‌شده‌ی demo1 (`.sidebar:hover{width:280px}`) فقط روی
//     این روت خاموش می‌شود: سایدبار `z-20` است و باز شدنش روی hover دقیقاً
//     روی این ستون می‌افتد و فهرست گفت‌وگوها را می‌پوشاند (در تست مرورگر،
//     ماوس داخل ستون گیر می‌افتاد و کلیک بعدی timeout می‌گرفت). باز کردن
//     سایدبار با کلیدِ خودش سر جایش است و ستون را کنار می‌برد.
//  5) `z-10` (نه `z-20` ی سایدبار demo1) تا سایدبارِ بازشده همچنان بالاتر باشد.
//  6) `bg-muted` + `border-e border-input` — رنگِ ستون دومِ demo4 ی upstream
//     (آن‌جا از `bg-muted` ی <body> می‌آمد؛ بدنه‌ی این اپ demo1 است، پس رنگ
//     روی خودِ ستون نوشته شده).
//  7) جعبه‌ی `max-h-[calc(100vh-2rem)]` ی upstream به ستونِ flex با `min-h-0`
//     عوض شد تا فهرست داخلِ سرتیتر اسکرول شود و دکمه‌ی «گفت‌وگوی تازه» هیچ‌وقت
//     بالا نرود (همان تفاوتی که سازمان هوشمند هم دارد).
import { AssistantChats } from './assistant-chats'

/**
 * عرض ستون دوم. همان `--sidebar-default-width` ی demo1 (۲۸۰px،
 * `styles/metronic/demo1.css`) تا با سایدبارِ بازشده هم‌عرض باشد.
 */
export const ASSISTANT_CHATS_WIDTH_PX = 280

const SLOT = 'assistant-chats-column'

/** ۱۰۲۴px = `lg` ی پیش‌فرض Tailwind؛ این اپ `--breakpoint-lg` را override نمی‌کند. */
const FRAME_CSS = `
@layer components {
  @media (min-width: 1024px) {
    body.demo1.sidebar-fixed:has([data-slot='${SLOT}']) .wrapper {
      padding-inline-start: calc(var(--sidebar-width) + ${ASSISTANT_CHATS_WIDTH_PX}px) !important;
    }
    body.demo1.sidebar-fixed.header-fixed:has([data-slot='${SLOT}']) .header {
      inset-inline-start: calc(var(--sidebar-width) + ${ASSISTANT_CHATS_WIDTH_PX}px) !important;
    }
    body.demo1.sidebar-collapse:has([data-slot='${SLOT}']) .sidebar:hover {
      width: var(--sidebar-width-collapse);
    }
  }
}
`

export function AssistantChatsColumn() {
  return (
    <div
      data-slot={SLOT}
      className="fixed top-0 bottom-0 z-10 hidden w-[280px] shrink-0 items-stretch border-e border-input bg-muted transition-[inset-inline-start] duration-300 ease-[ease] lg:flex lg:start-(--sidebar-width)"
    >
      <style>{FRAME_CSS}</style>
      <div className="flex min-h-0 min-w-0 grow flex-col ps-3.5 pe-1 my-5">
        <AssistantChats />
      </div>
    </div>
  )
}
