// Source: vendor/metronic/metronic-tailwind-react-demos/app/components/layouts/demo4/layout.tsx
// (9.3.4 TS/Next), checked against the 9.5.0 one at
// ~/vendor-drops/metronic-9.5.0/pkgs/metronic-tailwind-react-demos/metronic-tailwind-react-demos/typescript/vite/src/layouts/demo4/layout.tsx.
// The two differ only in (a) vite/react-router imports + Helmet title, (b) the
// toolbar icon buttons gaining `hover:bg-primary/10` and the outline one
// `hover:bg-background`, (c) 9.3.4 skipping the layout toolbar on
// `/user-management`. 9.5.0 ships ONLY `layout.tsx` for demo4 — its
// `components/` folder is missing from the drop (the same packaging gap
// VENDOR_NOTES.md records for TS/Next) — so header/sidebar/footer come from
// 9.3.4, which is the newest copy that exists.
//
// SMO-M36/B (Saeed 08/17): «Layout 4» — the most height for the content,
// above all for the chat. Before this the app ran demo1 (fixed header on every
// viewport + fixed sidebar) with demo4's icon column grafted on.
//
// Deliberate differences from upstream:
//  1) The layout Toolbar (ToolbarHeading + Search/Notifications/Export) is not
//     rendered: every page here renders its own `@atlas/ui` Toolbar (upstream
//     itself skips the layout toolbar on routes that do, see (c) above), and
//     the chat page renders `ChatToolbar`. Rendering it as well would print
//     each title twice — the exact duplication this card removes.
//     {/* TODO (Metronic): <SearchDialog />, <NotificationsSheet /> — no
//     search index and no Notification API yet. */}
//  2) The chat route (`/dashboard/chat/**`) gets a height-bounded frame:
//     `h-dvh` on the root and `min-h-0` down the chain, no `pt-5`, no footer,
//     tighter margins (`lg:my-2.5 lg:me-2.5`, full-bleed below lg), and no
//     `kt-scrollable-y-auto` — the chat's columns scroll themselves. Every
//     other route keeps upstream's frame exactly (`m-5 lg:mt-5`, `pt-5`,
//     Footer inside the scrolling frame).
//  3) Sidebar collapse is kept (it existed before this card): collapsed ⇒
//     `--sidebar-width:70px` (icon column only). One `useBodyClass` string
//     carries either width — never both, since two arbitrary properties for
//     the same variable on <body> would be decided by stylesheet order.
//     `APP_SETTINGS.layouts.demo1.sidebarCollapse` still seeds a new user's
//     collapse state (`config/settings.config.ts` is platform-owned; its
//     `demo1` key is only a name here).
//  4) `useIsMobile(1024)` instead of the `@atlas/ui` default (992): the
//     breakpoint has to agree with the `lg:` utilities this markup uses.
//  5) `setOption('layout', 'demo4')` is not called — nothing in this app reads
//     `settings.layout`.
//  6) `role="content"` on <main> dropped — not a valid ARIA role (see the
//     note this file carried since card 52).
//
// `WorkshopShell` (card 52) is kept: Saeed's 08/14 decision parked it, it may
// come back.
'use client'

import { ReactNode, useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { useIsMobile } from '@atlas/ui'
import { useSidebar } from '@/hooks/use-sidebar'
import { useBodyClass } from '@/hooks/use-body-class'
import { APP_SETTINGS } from '@/config/settings.config'
import { Sidebar } from './sidebar/sidebar'
import { Header } from './header/header'
import { Footer } from './footer/footer'
import { isWorkshopRoute } from './workshop-route'
import { ChatTitleProvider } from './chat-title-context'

// تابعِ تصمیم کنارِ این فایل زندگی می‌کند (`workshop-route.ts`) تا تستِ واحدش
// درختِ React را بار نکند؛ اینجا دوباره export می‌شود تا مصرف‌کننده یک جا را
// بشناسد.
export { isWorkshopRoute, WORKSHOP_ROOT } from './workshop-route'

export function DashboardLayout({ children }: { children: ReactNode }) {
  // تصمیم سعید ۱۴۰۵/۰۸/۱۴: پوسته‌ی اصلی همه‌جا — از SMO-M36/B همان Layout 4.
  // `WorkshopShell` و `isWorkshopRoute` حذف نشده‌اند؛ در آینده بازمی‌گردند.
  return <Demo4Shell>{children}</Demo4Shell>
}

/**
 * پوسته‌ی کارگاه: هیچ chrome ی. فقط یک ستونِ تمام‌ارتفاع که `min-h-0` دارد تا
 * ستون‌های داخلی (ریل / رشته / پنل) بتوانند خودشان اسکرول بگیرند.
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
function WorkshopShell({ children }: { children: ReactNode }) {
  return <div className="flex h-dvh min-h-0 w-full grow flex-col overflow-hidden">{children}</div>
}

/** Upstream frame classes, verbatim (demo4/layout.tsx). */
const FRAME = {
  root: 'flex grow',
  column: 'flex flex-col lg:flex-row grow pt-(--header-height) lg:pt-0',
  box: 'flex grow rounded-xl bg-background border border-input lg:ms-(--sidebar-width) mt-0 lg:mt-5 m-5',
  scroller: 'flex flex-col grow kt-scrollable-y-auto lg:[--kt-scrollbar-width:auto] pt-5',
  main: 'grow',
}

/** Chat route frame — see difference (2) in the header. */
const CHAT_FRAME = {
  root: 'flex h-dvh min-h-0 w-full grow overflow-hidden',
  column: 'flex min-h-0 min-w-0 grow flex-col lg:flex-row pt-(--header-height) lg:pt-0',
  box: 'flex min-h-0 min-w-0 grow overflow-hidden bg-background border-t border-input lg:rounded-xl lg:border lg:my-2.5 lg:me-2.5 lg:ms-(--sidebar-width)',
  scroller: 'flex min-h-0 min-w-0 grow flex-col overflow-hidden',
  main: 'flex min-h-0 min-w-0 grow flex-col',
}

function Demo4Shell({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const isMobileMode = useIsMobile(1024)
  const { isCollapsed, toggleCollapse } = useSidebar()
  // Same segment-boundary test the workshop shell used (card 52, checked).
  const isChat = isWorkshopRoute(pathname)
  const frame = isChat ? CHAT_FRAME : FRAME

  // یک‌بار در عمر برنامه: اگر config جمع‌شده می‌خواهد و حالتِ ذخیره‌شده‌ای
  // نیست، همان را اعمال کن. `localStorage` (انتخابِ خودِ کاربر) همیشه برنده
  // است — پس این فقط پیش‌فرضِ کاربر تازه را درست می‌کند.
  useEffect(() => {
    const hasStoredPreference = !!window.localStorage.getItem('sidebar-state')
    if (!hasStoredPreference && APP_SETTINGS.layouts.demo1.sidebarCollapse && !isCollapsed) {
      toggleCollapse()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Upstream: `[--header-height:60px] [--sidebar-width:290px] lg:overflow-hidden bg-muted!`
  useBodyClass(
    isCollapsed
      ? '[--header-height:60px] [--sidebar-width:70px] lg:overflow-hidden bg-muted!'
      : '[--header-height:60px] [--sidebar-width:290px] lg:overflow-hidden bg-muted!',
  )

  return (
    // SMO-M28: ChatTitleProvider دور کل پوسته می‌نشیند تا هدر موبایل (که در درخت
    // بالاتر از صفحه‌ی چت است) بتواند نام سشن انتخاب‌شده را از context بخواند.
    <ChatTitleProvider>
      <div className={frame.root}>
        {isMobileMode && <Header />}

        <div className={frame.column}>
          {!isMobileMode && <Sidebar />}

          <div className={frame.box}>
            <div className={frame.scroller}>
              <main className={frame.main}>{children}</main>

              {!isChat && <Footer />}
            </div>
          </div>
        </div>
      </div>
    </ChatTitleProvider>
  )
}
