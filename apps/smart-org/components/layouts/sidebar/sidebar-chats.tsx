'use client'
// فهرست اخیر گفتگوها در سایدبار — زیر منو، مثل «Recents» ی claude.ai.
// تصمیم سعید ۱۴۰۵/۰۸/۱۴: ریل گفتگوها از صفحه‌ی چت حذف شد و اینجا آمد.
// داده از GET /api/chat می‌آید (همان endpoint که کارگاه چت مصرف می‌کند).
// حالت جمع‌شده‌ی سایدبار: کامپوننت چیزی رندر نمی‌کند.
// 🔴 `useSearchParams` نیاز به `Suspense` دارد — `SidebarChats` را مستقیم
// export نمی‌کنیم؛ wrapper با Suspense export می‌شود.
import { Suspense, useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { Button, KeenIcon } from '@atlas/ui'
import { useSidebar } from '@/hooks/use-sidebar'
import { cn } from '@/lib/utils'
import type { ConversationSummary } from '@/app/dashboard/chat/types'

function SidebarChatsInner({ forceShow = false }: { forceShow?: boolean }) {
  const { isCollapsed } = useSidebar()
  const [conversations, setConversations] = useState<ConversationSummary[]>([])
  const router = useRouter()
  const searchParams = useSearchParams()
  const pathname = usePathname()
  const activeId = searchParams.get('c')
  const isChatPage = pathname.startsWith('/dashboard/chat')

  useEffect(() => {
    fetch('/api/chat')
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { conversations: ConversationSummary[] } | null) => {
        if (data?.conversations) setConversations(data.conversations)
      })
      .catch(() => {/* بی‌صدا */})
  }, [pathname])

  // حالت جمع‌شده: پنهان (در کشوی موبایل با forceShow=true نادیده گرفته می‌شود)
  if (isCollapsed && !forceShow) return null

  return (
    <div className="border-t border-border pb-2">
      <div className="flex items-center justify-between gap-1 px-5 py-2.5">
        <p className="text-[0.6875rem] font-medium uppercase text-muted-foreground/70">
          گفتگوها
        </p>
        <Button
          variant="ghost"
          mode="icon"
          size="sm"
          className="size-6"
          title="گفتگوی تازه"
          aria-label="گفتگوی تازه"
          onClick={() => router.push('/dashboard/chat')}
        >
          <KeenIcon icon="plus" className="text-sm" />
        </Button>
      </div>

      <div className="space-y-0.5 px-3">
        {conversations.length === 0 && (
          <p className="px-2 py-1.5 text-xs text-muted-foreground">گفتگویی وجود ندارد</p>
        )}
        {conversations.map((conv) => (
          <Link
            key={conv.id}
            href={`/dashboard/chat?c=${conv.id}`}
            className={cn(
              'flex items-center gap-2 rounded px-2 py-1.5 text-sm transition-colors',
              'text-accent-foreground hover:text-primary hover:bg-muted/60',
              isChatPage && activeId === conv.id && 'bg-muted text-primary font-medium',
            )}
          >
            <KeenIcon icon="message-text-2" className="shrink-0 text-sm opacity-60" />
            <span className="truncate">{conv.title?.trim() || 'بدون عنوان'}</span>
          </Link>
        ))}
      </div>
    </div>
  )
}

export function SidebarChats({ forceShow = false }: { forceShow?: boolean }) {
  return (
    <Suspense fallback={null}>
      <SidebarChatsInner forceShow={forceShow} />
    </Suspense>
  )
}
