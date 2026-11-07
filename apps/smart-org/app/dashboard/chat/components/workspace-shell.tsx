'use client'

// کارت ۵۲ / م‌۳ — ستون‌بندیِ کارگاه، و فقط ستون‌بندی.
//
// این فایل **هیچ منطقی ندارد**: نه fetch، نه state ی گفتگو، نه خبری از سشن.
// هر چیزی که با API حرف می‌زند در `chat-workspace.tsx` ماند (حلقه‌ی رندرِ
// `fd460e6f` و `useMemo`/`useCallback` های کارت ۵۰ دست‌نخورده). تنها state ی
// اینجا «ستونِ کناری باز است یا نه» است.
//
// سه ستون (مرجعِ تصویری `docs/smart-org/features/session-console/ref/
// claude-code-layout.png`):
//   ریل  ·  رشته + composer  ·  پنلِ کناریِ ۳۶۰px
//
// 🔴 بسته‌ی پس از MVP (تصمیم ۱۷ ی سعید، بسته‌ی «۳۰-ب»): ابزارهای کاربردی و
// دکمه‌ی دانلودِ فایلِ سشن بعداً **داخل همین `sidePanel`** و داخل حباب‌های
// کارت ۵۰ می‌نشینند — جایشان همین‌جاست و این ستون‌بندی برایشان جابه‌جا
// نمی‌شود.
//
// رفتارِ کارت ۵۰ب (تصمیم ۱۵ ی سعید) که این پوسته میزبانش است:
//   • موبایل (< 768px): یک ستون در هر لحظه — ریل **یا** رشته. کشو فقط اینجا.
//   • تبلت (768–1023px) و دسکتاپ (≥ 1024px): ریل کنارِ محتوا، با دکمه‌ی
//     نمایش/پنهان. همان دکمه و همان حالتِ ذخیره‌شده‌ی سایدبار.
// چرا همان `useSidebar`: در مسیرِ کارگاه سایدبارِ Metronic اصلاً رندر نمی‌شود
// و ریل **جای** آن نشسته — پس «ستونِ کناری باز است؟» یک مفهوم است، نه دو تا،
// و کاربر همان toggle ی آشنا و همان localStorage را می‌گیرد. هیچ خطی از
// `hooks/use-sidebar.ts` عوض نشد؛ فقط خوانده می‌شود.

import type { ReactNode } from 'react'
import { ChevronFirst, Menu } from 'lucide-react'
import { Button, useIsMobile } from '@atlas/ui'
import { cn } from '@/lib/utils'
import { useSidebar } from '@/hooks/use-sidebar'

/** عرضِ ریل — همان `--sidebar-default-width` ی دمو۱ (۲۸۰px). */
const RAIL_WIDTH = 'w-[17.5rem]'
/** م‌۳: پنلِ کناری ۳۶۰px. */
const SIDE_PANEL_WIDTH = 'w-[22.5rem]'
/**
 * SMO-M36/G: عرض پنل جمع = ردیف آیکونی (دکمه‌ی `sm` ی آیکونی ۲۸px + `p-2`).
 * عدد ثابت به‌جای `w-auto` ی پیشین، چون `width: auto` قابل transition نیست.
 */
const SIDE_PANEL_COLLAPSED_WIDTH = 'w-11'

export interface WorkspaceShellProps {
  /**
   * ستونِ اول — اگر داده نشود، رشته تمام عرض را می‌گیرد.
   * تصمیم سعید ۱۴۰۵/۰۸/۱۴: ریل گفتگوها به سایدبار اصلی رفت.
   */
  rail?: ReactNode
  /** ستونِ میانی — رشته + composer، یا `SessionDetail`، یا حالتِ خالی. */
  children: ReactNode
  /**
   * م‌۳: ستونِ سوم. `undefined` ⇒ ستون **رندر نمی‌شود** (بی جای خالیِ
   * دیده‌شدنی). محتوایش کارِ کارت ۵۳ است.
   */
  sidePanel?: ReactNode
  /**
   * SMO-M36/D2: پنل جمع است — ستون به عرضِ ردیف آیکونی‌اش کوچک می‌شود
   * (به‌جای ۳۶۰px)، تا دکمه‌ی پهن کردن همیشه در دسترس بماند.
   */
  sidePanelCollapsed?: boolean
  /** بنرها (چ‌ت۲ و خطا) — بالای هر سه ستون، بی اسکرول. */
  banners?: ReactNode
  /**
   * موبایل: کدام ستون دیده شود. `true` ⇒ ریل، `false` ⇒ رشته.
   * روی تبلت/دسکتاپ بی‌اثر است — آنجا هر دو ستون هستند.
   * وقتی `rail` نداده شده، این prop بی‌اثر است.
   */
  railOnMobile?: boolean
}

export function WorkspaceShell({
  rail,
  children,
  sidePanel,
  sidePanelCollapsed = false,
  banners,
  railOnMobile = false,
}: WorkspaceShellProps) {
  // ۷۶۸px = `md` ی Tailwind، همان مرزی که کارت ۵۰ب در `dashboard-layout.tsx`
  // و `header.tsx` گذاشت. زیرِ آن کشو، بالایش ستون.
  const isMobile = useIsMobile(768)
  const { isOpen, toggle } = useSidebar()

  // سه حالتِ انحصاری — هرگز `flex` و `hidden` با هم روی یک عنصر، چون ترتیبِ
  // utility های `display` در Tailwind تضمین‌شده نیست (همان تله‌ای که در
  // `reference_metronic_layout_gotchas` ثبت است).
  const railClass = isMobile
    ? railOnMobile
      ? 'flex w-full min-h-0 flex-col'
      : 'hidden'
    : isOpen
      ? cn('flex min-h-0 shrink-0 flex-col border-e border-border', RAIL_WIDTH)
      : 'hidden'

  const threadClass = isMobile && railOnMobile ? 'hidden' : 'flex min-h-0 min-w-0 grow flex-col'

  return (
    // SMO-M36/B: `grow` — در Layout 4 والد (`app/dashboard/chat/layout.tsx`)
    // یک ستون flex است و ارتفاع را با flex می‌دهد، نه با `calc` ی ثابت.
    <div className="flex h-full min-h-0 w-full min-w-0 grow flex-col">
      {banners ? <div className="shrink-0 space-y-3 px-4 pt-4">{banners}</div> : null}

      <div className="flex min-h-0 w-full min-w-0 grow">
        {/*
          ناودانِ دکمه — همیشه هست (روی تبلت/دسکتاپ)، پس باز و بسته کردنِ ریل
          هیچ عنصری را جابه‌جا نمی‌کند و دکمه وقتی ریل پنهان است هم در دسترس
          می‌ماند. روی موبایل نیست: آنجا برگشت به ریل با دکمه‌ی «بازگشت» ی
          خودِ رشته انجام می‌شود (کارت ۴۶).
        */}
        <div className={cn('shrink-0 flex-col items-center border-e border-border py-2', (!rail || isMobile) ? 'hidden' : 'flex')}>
          <Button
            variant="ghost"
            mode="icon"
            size="sm"
            className="size-8"
            aria-label={isOpen ? 'پنهان کردن فهرست' : 'نمایش فهرست'}
            title={isOpen ? 'پنهان کردن فهرست' : 'نمایش فهرست'}
            aria-expanded={isOpen}
            onClick={toggle}
          >
            {/* RTL: `ChevronFirst` به ابتدای خط اشاره می‌کند — همان جهتی که
                سایدبار دمو۱ هم استفاده می‌کند (`sidebar/sidebar.tsx`). */}
            {isOpen ? <ChevronFirst className="size-4! rtl:rotate-180" /> : <Menu className="size-4!" />}
          </Button>
        </div>

        {/* ستونِ ۱ — ریل. فقط وقتی `rail` داده شده رندر می‌شود. */}
        {rail !== undefined && (
          <aside data-slot="workshop-rail" className={railClass}>
            {rail}
          </aside>
        )}

        {/* ستونِ ۲ — رشته + composer */}
        <main data-slot="workshop-thread" className={threadClass}>
          {children}
        </main>

        {/* ستونِ ۳ — م‌۳: نبود ⇒ نیست. */}
        {sidePanel === undefined ? null : (
          <aside
            data-slot="workshop-side-panel"
            className={cn(
              // SMO-M36/F: no border between the thread and the panel.
              'shrink-0 flex-col',
              // موبایل جا ندارد؛ آنجا پنل بخشی از همان ستونِ تک می‌شود (کارت ۵۳).
              // min-w-0: مانع کِش‌شدن ستون توسط محتوای بدون wrap می‌شود.
              // SMO-M36/G: عرض با transition ی ۲۰۰ms باز و بسته می‌شود؛ محتوا در
              // قابی با عرض نهایی خودش می‌نشیند و `overflow-hidden` آن را می‌بُرد
              // ⇒ حین انیمیشن هیچ چیزی دوباره چیده نمی‌شود (بی پرش). قاب از
              // ابتدای ستون (سمت رشته) لنگر دارد، پس دکمه‌ی جمع/پهن سر جایش می‌ماند.
              isMobile
                ? 'hidden'
                : cn(
                    'flex min-h-0 min-w-0 overflow-hidden transition-[width] duration-200 ease-out motion-reduce:transition-none',
                    sidePanelCollapsed ? SIDE_PANEL_COLLAPSED_WIDTH : SIDE_PANEL_WIDTH,
                  ),
            )}
          >
            <div
              className={cn(
                'flex h-full min-h-0 shrink-0 flex-col',
                sidePanelCollapsed ? SIDE_PANEL_COLLAPSED_WIDTH : SIDE_PANEL_WIDTH,
              )}
            >
              {sidePanel}
            </div>
          </aside>
        )}
      </div>
    </div>
  )
}
