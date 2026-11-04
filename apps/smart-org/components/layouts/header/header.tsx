// Source: apps/mizban/components/layouts/header/header.tsx (که از apps/etebar و
// در نهایت از vendor/metronic/.../layout-1 می‌آید).
//
// تفاوت‌ها با میزبان، همه عمدی:
//  ۱) `ActiveEventBadge` ندارد — آن کامپوننت دامنه‌ی میزبان است.
//  ۲) شیت دوم (mega-menu ی موبایل که breadcrumb را در یک کشو نشان می‌داد) حذف
//     شد: منوی این اپ سه آیتم تخت است، breadcrumb هم روی موبایل داخل خودِ
//     هدر رندر می‌شود، پس آن دکمه یک کشوی خالی باز می‌کرد.
//  ۳) `profileHref`/`settingsHref` را صریحاً `null` می‌دهیم — پیش‌فرض
//     `HeaderUserMenu` ی `@atlas/ui` به `/dashboard/profile` و
//     `/dashboard/settings` لینک می‌دهد و هیچ‌کدام در این اپ وجود ندارند؛
//     بدون این دو، منوی کاربر دو لینک ۴۰۴ داشت.
//  ۴) برچسب نقش از `WorkspaceRole` ی اسکیمای این اپ می‌آید، و کاربر مدیریت
//     پلتفرم (که عضو هیچ محیط کاری نیست) برچسب خودش را می‌گیرد.
'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Menu } from 'lucide-react'
import { signOut } from 'next-auth/react'
import {
  Button,
  Container,
  DropdownMenuItem,
  HeaderBreadcrumb,
  HeaderUserMenu,
  KeenIcon,
  Sheet,
  SheetBody,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  useIsMobile,
} from '@atlas/ui'
import { SidebarMenu } from '../sidebar/sidebar-menu'
import { SidebarChats } from '../sidebar/sidebar-chats'
import { sidebarMenu, type MenuItem } from '@/config/menu'
import { branding } from '@/config/branding'
import { useCurrentUser } from '@/hooks/use-current-user'
import { useMenu } from '@/hooks/use-menu'
import { useScrollPosition } from '@/hooks/use-scroll-position'
import { useSidebar } from '@/hooks/use-sidebar'
import { useConsoleAccess } from '@/components/layouts/console-access-context'
import { useChatTitle } from '@/components/layouts/chat-title-context'
import { cn } from '@/lib/utils'

/** `WorkspaceRole` ی `packages/core/database/prisma/smart-org/schema.prisma` */
const ROLE_LABELS: Record<string, string> = {
  OWNER: 'مالک',
  ADMIN: 'مدیر محیط کاری',
  MANAGER: 'مدیر واحد',
  MEMBER: 'کارمند',
  VIEWER: 'فقط خواندن',
}

const PLATFORM_ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: 'مدیر ارشد پلتفرم',
  ADMIN: 'مدیر پلتفرم',
  SUPPORT: 'پشتیبانی پلتفرم',
}

export function Header() {
  const [isSidebarSheetOpen, setIsSidebarSheetOpen] = useState(false)
  const pathname = usePathname()
  // موبایل: < 768px — فقط این حالت کشوی ناوبری می‌گیرد.
  // تبلت (768–1023px): mobileMode=false؛ سایدبار ثابت کنار محتوا نمایش دارد
  // و دکمه‌ی toggle در همین header نشان می‌دهد (نه کشو).
  const mobileMode = useIsMobile(768)
  const { isOpen, toggle } = useSidebar()
  const scrollPosition = useScrollPosition()
  const headerSticky = scrollPosition > 0
  const { getBreadcrumb } = useMenu(pathname)
  const { user } = useCurrentUser()
  const showConsole = useConsoleAccess()
  // SMO-M28: نام سشن انتخاب‌شده در چت — برای breadcrumb «گفتگو › <نام سشن>»
  const { chatSessionTitle } = useChatTitle()

  // بستن کشو هنگام رفتن به مسیر دیگر — بدون useEffect (الگوی میزبان).
  const [prevPathname, setPrevPathname] = useState(pathname)
  if (pathname !== prevPathname) {
    setPrevPathname(pathname)
    setIsSidebarSheetOpen(false)
  }

  const breadcrumbItems = useMemo(() => {
    const base = getBreadcrumb(sidebarMenu) as MenuItem[]
    // وقتی سشنی انتخاب شده، عنوانش کنار «گفتگو» می‌نشیند؛ وگرنه فقط «گفتگو».
    // نام‌های خیلی طولانی با «…» کوتاه می‌شوند (بیش از ۴۰ کاراکتر).
    if (chatSessionTitle) {
      const truncated =
        chatSessionTitle.length > 40
          ? chatSessionTitle.slice(0, 40) + '…'
          : chatSessionTitle
      return [...base, { title: truncated }]
    }
    return base
  }, [getBreadcrumb, chatSessionTitle])

  const roleLabel = user?.isPlatformAdmin
    ? (PLATFORM_ROLE_LABELS[user?.platformRole ?? ''] ?? 'مدیر پلتفرم')
    : (ROLE_LABELS[user?.role ?? ''] ?? user?.role ?? null)

  return (
    <header
      className={cn(
        'header fixed top-0 z-10 start-0 flex items-stretch shrink-0 border-b border-transparent bg-background end-0 pe-[var(--removed-body-scroll-bar-size,0px)]',
        headerSticky && 'border-b border-border',
      )}
    >
      <Container className="flex justify-between items-stretch lg:gap-4">
        {/* موبایل/تبلت: نام برند + دکمه‌ی ناوبری — سمت راست (start) در RTL
            این div زیر lg (< 1024px) نمایش دارد: هم موبایل هم تبلت. */}
        <div className="flex lg:hidden items-center gap-2.5 order-first">
          <Link href="/dashboard" className="flex shrink-0 items-center gap-2" aria-label={branding.name}>
            <span className="flex size-8 items-center justify-center rounded-lg bg-white/90 p-1">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={branding.logo} alt={branding.name} width={24} height={24} className="object-contain" />
            </span>
            <span className="font-bold text-foreground">{branding.shortName}</span>
          </Link>
          {mobileMode ? (
            /* موبایل (< 768px): کشوی ناوبری */
            <Sheet open={isSidebarSheetOpen} onOpenChange={setIsSidebarSheetOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" mode="icon" aria-label="منو">
                  <Menu className="text-muted-foreground/70" />
                </Button>
              </SheetTrigger>
              {/* `side="right"` درست است و نه `start`: سایدبار دمو۱ در RTL سمت
                  راست است و کشو باید از همان لبه بیاید. */}
              <SheetContent className="p-0 gap-0 w-[275px]" side="right" close={false}>
                {/* `SheetHeader` ی خالی در میزبان/وکیل‌یار دو خطای قرمز کنسول
                    می‌دهد: Radix برای هر DialogContent یک DialogTitle لازم
                    دارد. عنوانِ sr-only هم خطا را می‌بندد و هم کشو را برای
                    صفحه‌خوان نام‌دار می‌کند. */}
                <SheetHeader className="p-0 space-y-0">
                  <SheetTitle className="sr-only">منوی اصلی</SheetTitle>
                </SheetHeader>
                <SheetBody className="p-0 overflow-y-auto">
                  <SidebarMenuDrawerHeader />
                  <SidebarMenu />
                  <SidebarChatsDrawer />
                </SheetBody>
              </SheetContent>
            </Sheet>
          ) : (
            /* تبلت (768–1023px): دکمه‌ی نمایش/پنهان سایدبار ثابت
               این div زیر lg:hidden است پس روی دسکتاپ اصلاً رندر نمی‌شود. */
            <Button
              variant="ghost"
              mode="icon"
              aria-label={isOpen ? 'پنهان کردن منو' : 'نمایش منو'}
              onClick={toggle}
            >
              <Menu className="text-muted-foreground/70" />
            </Button>
          )}
        </div>

        {/* دسکتاپ: breadcrumb — سمت راست (start) */}
        <div className="hidden lg:flex items-center order-first">
          <HeaderBreadcrumb items={breadcrumbItems} />
        </div>

        {/* کنش‌ها — سمت چپ (end) */}
        <div className="flex items-center gap-3 me-auto lg:me-0 lg:ms-auto">
          {/* TODO: HeaderOrganizationSwitcher — سوییچ محیط کاری وقتی کاربر چند
              Membership داشت؛ lib/auth.ts فعلاً فقط اولین عضویت را در سشن
              می‌گذارد (take: 1). */}
          {/* TODO: NotificationBell — مدل Notification در اسکیما هست ولی API و
              صفحه‌اش هنوز نه. */}
          <HeaderUserMenu
            user={{
              name: user?.name,
              subtitle: user?.mobile,
              roleLabel,
            }}
            profileHref={null}
            settingsHref={null}
            onSignOut={() => signOut({ callbackUrl: '/login' })}
            extraMenuItems={
              showConsole ? (
                <DropdownMenuItem asChild>
                  <Link href="/dashboard/console" className="flex items-center gap-2">
                    <KeenIcon icon="technology-4" className="size-4" />
                    مدیریت دستگاه‌ها
                  </Link>
                </DropdownMenuItem>
              ) : undefined
            }
          />
        </div>
      </Container>
    </header>
  )
}

/** سرِ کشوی موبایل — لوگوی تصویری + نام برند. */
function SidebarMenuDrawerHeader() {
  return (
    <div className="flex items-center gap-2.5 border-b border-border px-5 py-4">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-white/90 p-1">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={branding.logo} alt={branding.name} width={24} height={24} className="object-contain" />
      </span>
      <span className="text-sm font-bold text-foreground">{branding.shortName}</span>
    </div>
  )
}

/** فهرست گفتگوها در کشوی موبایل — بدون بررسی isCollapsed. */
function SidebarChatsDrawer() {
  return <SidebarChats forceShow />
}
