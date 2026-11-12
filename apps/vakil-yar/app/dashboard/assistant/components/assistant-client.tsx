'use client'

// کامپوننت کلاینت صفحه‌ی دستیار (VKL-M11/3b):
// - URL ?chat=<id> برای بازکردن گفت‌وگوی موجود (بارگذاری مجدد و لینک از سایدبار)
// - سایدبار اصلی موقع ورود به این صفحه جمع می‌شود، موقع خروج وضعیت قبلی برمی‌گردد
// - سایدبار دوم (ChatSidebar) در کنار سایدبار اصلی (desktop)
// - موبایل: دکمه‌ی Sheet برای نمایش فهرست گفت‌وگوها
import { useCallback, useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import {
  Button,
  KeenIcon,
  Sheet,
  SheetBody,
  SheetContent,
  SheetHeader,
  SheetTitle,
  useIsMobile,
} from '@atlas/ui'
import { useSidebar } from '@/hooks/use-sidebar'
import { AiChat, type ChatMode } from './ai-chat'
import { ChatSidebar } from './chat-sidebar'

const SUGGESTIONS: { icon: string; label: string; prompt: string; mode?: ChatMode }[] = [
  { icon: 'calendar-tick', label: 'برنامه‌ی امروز و این هفته', prompt: 'برنامه‌ی کاری امروز و این هفته‌ام را با اولویت بچین.', mode: 'plan' },
  { icon: 'courthouse', label: 'جلسات نزدیک و آمادگی لازم', prompt: 'برای جلسات دادگاه سه روز آینده، چه مدارک و آمادگی‌ای لازم است؟ برای هر پرونده جداگانه بگو.' },
  { icon: 'bill', label: 'پرونده‌های چک', prompt: 'پرونده‌های مطالبه‌ی وجه چک دفتر را فهرست کن و برای هر کدام قدم بعدی پیشنهادی را بگو.' },
  { icon: 'document', label: 'پیش‌نویس لایحه', prompt: 'یک پیش‌نویس کوتاه لایحه‌ی دفاعیه برای پرونده‌ی تصرف عدوانی ملک مسکونی که جلسه‌اش نزدیک‌تر است بنویس.' },
  { icon: 'calendar-add', label: 'ثبت اقدام با یک جمله', prompt: '۲۸ آبان ساعت ۱۰ جلسه‌ی کارشناسی پرونده‌ی فسخ قرارداد پیمانکاری مؤسسه‌ی عمران توس را ثبت کن' },
  { icon: 'chart-simple', label: 'گزارش وضعیت دفتر', prompt: 'یک گزارش کوتاه مدیریتی از وضعیت پرونده‌های جاری دفتر بده: تعداد به تفکیک نوع دعوا و وضعیت، و سه پرونده‌ای که بیشترین توجه را لازم دارند.' },
]

export function AssistantClient({ initialChatId }: { initialChatId: string | null }) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const isMobile = useIsMobile()
  const { setCollapsed } = useSidebar()
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)

  // chatId فعال از URL (با تقدم؛ تغییرات از AiChat ⇒ router.replace ⇒ searchParams)
  const activeChatId = searchParams.get('chat') ?? null

  // جمع کردن سایدبار اصلی هنگام ورود به صفحه و برگرداندن هنگام خروج. isCollapsed در localStorage
  // persist است ⇒ با reload داخل دستیار «جمع» خوانده می‌شود؛ نشانگر localStorage (کنار همان persist) می‌گوید جمع‌شدن کار
  // خود دستیار بوده تا خروج باز هم منو را باز کند (VKL-M11، تست مرورگر).
  useEffect(() => {
    const KEY = 'vy-assistant-collapsed'
    const forced = localStorage.getItem(KEY) === '1' || !useSidebar.getState().isCollapsed
    if (forced) {
      localStorage.setItem(KEY, '1')
      setCollapsed(true)
    }
    return () => {
      if (forced) {
        localStorage.removeItem(KEY)
        setCollapsed(false)
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // پاسخ AiChat: chatId تازه یا null (گفت‌وگوی تازه)
  const handleChatIdChange = useCallback(
    (id: string | null) => {
      if (id) {
        router.replace(`/dashboard/assistant?chat=${encodeURIComponent(id)}`)
        // وقتی یک chatId تازه می‌آید، فهرست سایدبار را بازخوانی کن
        setRefreshKey((k) => k + 1)
      } else {
        router.replace('/dashboard/assistant')
      }
    },
    [router],
  )

  // انتخاب گفت‌وگو از سایدبار
  const handleSelect = useCallback(
    (id: string) => {
      router.push(`/dashboard/assistant?chat=${encodeURIComponent(id)}`)
      if (isMobile) setMobileSheetOpen(false)
    },
    [router, isMobile],
  )

  // دکمه‌ی «گفت‌وگوی تازه» در سایدبار
  const handleNewChat = useCallback(() => {
    router.push('/dashboard/assistant')
    if (isMobile) setMobileSheetOpen(false)
  }, [router, isMobile])

  return (
    <div className="flex min-h-0 grow">
      {/* سایدبار دوم — فقط دسکتاپ */}
      {!isMobile && (
        <ChatSidebar
          activeChatId={activeChatId}
          onSelect={handleSelect}
          onNewChat={handleNewChat}
          refreshKey={refreshKey}
          className="sticky top-0 h-[calc(100vh-var(--header-height,64px))] self-start"
        />
      )}

      {/* محتوای اصلی */}
      <div className="min-w-0 flex-1 px-4 py-5 lg:px-6">
        {/* هدر صفحه */}
        <div className="mb-5 flex items-center gap-3">
          {isMobile && (
            <Button
              variant="outline"
              size="sm"
              mode="icon"
              onClick={() => setMobileSheetOpen(true)}
              aria-label="فهرست گفت‌وگوها"
              title="فهرست گفت‌وگوها"
            >
              <KeenIcon icon="category" />
            </Button>
          )}
          <div>
            <h1 className="text-lg font-semibold leading-tight">دستیار هوشمند</h1>
            <p className="text-sm text-muted-foreground">
              برنامه‌ریزی روزانه، آمادگی جلسات و پرسش حقوقی — بر پایه‌ی پرونده‌ها و جلسات ثبت‌شده‌ی دفتر شما
            </p>
          </div>
        </div>

        <AiChat
          key={activeChatId ?? 'new'}
          title="دستیار هوشمند وکالت‌خانه"
          subtitle="متصل به پرونده‌ها و جلسات دفتر شما"
          suggestions={SUGGESTIONS}
          chatId={activeChatId}
          onChatIdChange={handleChatIdChange}
        />
      </div>

      {/* موبایل: Sheet فهرست گفت‌وگوها */}
      {isMobile && (
        <Sheet open={mobileSheetOpen} onOpenChange={setMobileSheetOpen}>
          <SheetContent side="right" className="w-72 p-0">
            <SheetHeader className="border-b border-border px-4 py-3">
              <SheetTitle>گفت‌وگوها</SheetTitle>
            </SheetHeader>
            <SheetBody className="p-0">
              <ChatSidebar
                activeChatId={activeChatId}
                onSelect={handleSelect}
                onNewChat={handleNewChat}
                refreshKey={refreshKey}
                className="w-full border-e-0"
              />
            </SheetBody>
          </SheetContent>
        </Sheet>
      )}
    </div>
  )
}
