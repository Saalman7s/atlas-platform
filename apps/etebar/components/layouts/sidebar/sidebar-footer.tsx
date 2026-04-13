'use client'

import { Button } from '@/components/ui/button'
import { UserAvatar } from '@/components/ui/user-avatar'
import { LayoutGrid, MessageCircleMore } from 'lucide-react'
import { HeaderUserMenu } from '../header/header-user-menu'
import { useCurrentUser } from '@/hooks/use-current-user'

export function SidebarFooter() {
  const { user } = useCurrentUser()
  return (
    <div className="flex flex-col gap-5 items-center shrink-0 pb-5">
      <div className="flex flex-col gap-1.5">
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
