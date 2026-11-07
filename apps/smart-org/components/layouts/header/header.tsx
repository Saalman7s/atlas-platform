// Source: vendor/metronic/metronic-tailwind-react-demos/app/components/layouts/demo4/components/header.tsx
// (9.3.4 — 9.5.0 ships no demo4 components/).
//
// SMO-M36/B — Layout 4: this header exists only below `lg` (the layout renders
// it only when `useIsMobile(1024)`); on desktop the sidebar carries the logo
// and the user menu (`sidebar/sidebar-user-menu.tsx`), and the page itself
// carries its title. Before this card it was demo1's header, fixed on every
// viewport — 70px taken from the chat on desktop for a breadcrumb that
// repeated the session name the chat toolbar already showed.
//
// Deliberate differences from upstream:
//  1) `bg-muted` instead of `bg-[var(--page-bg)]`: `--page-bg` is defined
//     nowhere in the demos' CSS (upstream bug — the header is transparent and
//     only looks right because <body> is `bg-muted!`). Same colour, said once.
//  2) Between the logo and the menu button sits the breadcrumb (`@atlas/ui`
//     `HeaderBreadcrumb`, kept from the demo1 header) with the chat session
//     name as its last crumb (`chat-title-context`). Below 768px the chat
//     toolbar is not rendered (`session-chat.tsx`), so this is where the
//     session name is shown — exactly once per viewport. Between 768px and
//     1024px the chat toolbar shows it, so the header leaves it out.
//  3) Below 768px on the chat route the header also publishes the chat
//     actions slot (`ChatToolbarSlot`): the session's compact action bar
//     (back · connection · «…») portals into this row instead of taking a row
//     of its own above the thread.
//  4) Drawer: `side="right"`, not upstream's `left` — in RTL the sidebar is on
//     the right and the drawer has to come from that edge. Fixed `w-[290px]`
//     (upstream `w-(--sidebar-width)`): the variable is 70px while the desktop
//     sidebar is collapsed, and the drawer has no collapsed state.
//  5) An sr-only `SheetTitle` — Radix needs a DialogTitle per DialogContent
//     (the empty upstream `SheetHeader` logs two console errors).
//  6) Route-change close via the "previous pathname" render pattern instead
//     of upstream's `useEffect` (no extra render with a stale open drawer).
'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Menu } from 'lucide-react'
import {
  Button,
  Container,
  HeaderBreadcrumb,
  Sheet,
  SheetBody,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  useIsMobile,
} from '@atlas/ui'
import { IconNav } from '../sidebar/icon-nav'
import { SidebarSecondary } from '../sidebar/sidebar'
import { isWorkshopRoute } from '../workshop-route'
import { sidebarMenu, type MenuItem } from '@/config/menu'
import { branding } from '@/config/branding'
import { useMenu } from '@/hooks/use-menu'
import { useChatTitle } from '@/components/layouts/chat-title-context'
import { ChatToolbarSlot } from '@/app/dashboard/chat/components/chat-toolbar'

/** Longer session names are cut here; the row truncates with CSS as well. */
const TITLE_MAX = 40

export function Header() {
  const [isSheetOpen, setIsSheetOpen] = useState(false)
  const pathname = usePathname()
  // Same breakpoint `session-chat.tsx` uses to drop its toolbar (768px).
  const isPhone = useIsMobile(768)
  const isChat = isWorkshopRoute(pathname)
  const { getBreadcrumb } = useMenu(pathname)
  // SMO-M28: نام سشن انتخاب‌شده در چت — breadcrumb «گفتگو › <نام سشن>»
  const { chatSessionTitle } = useChatTitle()

  // Close the drawer when the route changes — without an effect.
  const [prevPathname, setPrevPathname] = useState(pathname)
  if (pathname !== prevPathname) {
    setPrevPathname(pathname)
    setIsSheetOpen(false)
  }

  const breadcrumbItems = useMemo(() => {
    const base = getBreadcrumb(sidebarMenu) as MenuItem[]
    // On tablets the chat toolbar already shows the name — see (2).
    if (chatSessionTitle && isPhone) {
      const truncated =
        chatSessionTitle.length > TITLE_MAX ? chatSessionTitle.slice(0, TITLE_MAX) + '…' : chatSessionTitle
      return [...base, { title: truncated }]
    }
    return base
  }, [getBreadcrumb, chatSessionTitle, isPhone])

  return (
    <header className="flex lg:hidden items-center fixed z-10 top-0 start-0 end-0 shrink-0 bg-muted h-(--header-height)">
      <Container className="flex items-center justify-between gap-2">
        <Link href="/dashboard" className="shrink-0" aria-label={branding.name}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={branding.logo} alt={branding.name} className="size-[30px] min-h-[30px] rounded-md object-contain" />
        </Link>

        {/* Breadcrumb — `HeaderBreadcrumb` carries `mb-2.5 lg:mb-0` for demo1's
            two-line mobile header; here it is one row, so the margin is
            zeroed and the last crumb (a long session name) truncates. */}
        <div className="flex min-w-0 grow items-center overflow-hidden [&>div]:mb-0 [&>div]:min-w-0 [&>div>span:last-child]:min-w-0 [&>div>span:last-child]:truncate [&_svg]:shrink-0">
          <HeaderBreadcrumb items={breadcrumbItems} />
        </div>

        {isChat && isPhone && <ChatToolbarSlot className="shrink-0" />}

        <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" mode="icon" className="-me-2 shrink-0 lg:hidden" aria-label="منو">
              <Menu />
            </Button>
          </SheetTrigger>
          <SheetContent className="p-0 gap-0 w-[290px]" side="right" close={false}>
            <SheetHeader className="p-0 space-y-0">
              <SheetTitle className="sr-only">منوی اصلی</SheetTitle>
            </SheetHeader>
            <SheetBody className="p-0 flex items-stretch shrink-0 overflow-y-auto bg-muted">
              <IconNav />
              <SidebarSecondary />
            </SheetBody>
          </SheetContent>
        </Sheet>
      </Container>
    </header>
  )
}
