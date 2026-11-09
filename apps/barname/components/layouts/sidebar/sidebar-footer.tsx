// Source: apps/etebar/components/layouts/sidebar/sidebar-footer.tsx
//
// مثل etebar، این فایل **mount نشده** است: چیدمان این اپ `demo1` است و در آن منوی کاربر
// در نوار بالا می‌نشیند، نه پای سایدبار (پای سایدبار الگوی `layout-1` ی starter-kit است).
// قانون ۲ ⇒ حذف نمی‌شود؛ اگر چیدمان عوض شد، همین‌جاست.
// تفاوت با مرجع: `UserAvatar` از `@atlas/ui` می‌آید، نه `@/components/ui/user-avatar`
// (قانون ۰ — این اپ هیچ `components/ui/*` ندارد).
'use client'

import { Button, UserAvatar } from '@atlas/ui'
import { LayoutGrid, MessageCircleMore } from 'lucide-react'
import { HeaderUserMenu } from '../header/header-user-menu'
import { useCurrentUser } from '../hooks/use-current-user'

export function SidebarFooter() {
  const { user } = useCurrentUser()
  return (
    <div className="flex flex-col gap-5 items-center shrink-0 pb-5">
      <div className="flex flex-col gap-1.5">
        {/* TODO: این دو دکمه در مترونیک (و در etebar) بی handler هستند — چت و جعبه‌ی
            برنامه‌ها در این اپ وجود ندارد. */}
        <Button
          variant="ghost"
          mode="icon"
          className="hover:bg-background hover:[&_svg]:text-primary"
        >
          <MessageCircleMore className="size-4.5!" />
        </Button>
        <Button
          variant="ghost"
          mode="icon"
          className="hover:bg-background hover:[&_svg]:text-primary"
        >
          <LayoutGrid className="size-4.5!" />
        </Button>
      </div>
      <HeaderUserMenu
        trigger={
          <button className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <UserAvatar name={user?.name} size="lg" />
          </button>
        }
      />
    </div>
  )
}
