'use client'

// کامپوننت کلاینت صفحه‌ی دستیار (VKL-M11).
// صفحه فقط «چت» است: فهرست گفت‌وگوها ستون دومِ سایدبارِ پوسته است
// (`components/layouts/sidebar/assistant-chats-column.tsx` — پورت از ستون دومِ
// سازمان هوشمند، کنار سایدبار مشکی جمع‌شده‌ی demo1)، نه یک پنل درون صفحه.
//
// VKL-M11/3c از این فایل برداشت: پنل دست‌ساز `chat-sidebar.tsx`، Sheet موبایلِ
// مخصوص صفحه (کشوی هدر فهرست را نشان می‌دهد) و منطق جمع‌کردن/برگرداندن سایدبار
// که به `components/layouts/dashboard-layout.tsx` منتقل شد — «این روت چه شکلی
// است» تصمیمِ پوسته است، نه صفحه.
//
// چیزی که ماند: همگام‌سازی `?chat=<id>` با URL و تیتر/پیشنهادهای چت.
import { useCallback } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { bumpAssistantChats } from '@/components/layouts/sidebar/assistant-chats-store'
import { AiChat, type ChatMode } from './ai-chat'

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

  // chatId فعال از URL (با تقدم؛ تغییرات از AiChat ⇒ router.replace ⇒ searchParams).
  // `initialChatId` همان مقدار است که سرور خوانده — فقط تا اولین رندرِ کلاینت لازم است.
  const activeChatId = searchParams.get('chat') ?? initialChatId

  // پاسخ AiChat: chatId تازه یا null (گفت‌وگوی تازه)
  const handleChatIdChange = useCallback(
    (id: string | null) => {
      if (id) {
        router.replace(`/dashboard/assistant?chat=${encodeURIComponent(id)}`)
        // ستون دومِ سایدبار باید گفت‌وگوی تازه (و عنوانِ به‌روزشده) را ببیند
        bumpAssistantChats()
      } else {
        router.replace('/dashboard/assistant')
      }
    },
    [router],
  )

  return (
    <div className="px-4 py-5 lg:px-6">
      <AiChat
        key={activeChatId ?? 'new'}
        title="دستیار هوشمند وکالت‌خانه"
        subtitle="متصل به پرونده‌ها و جلسات دفتر شما"
        suggestions={SUGGESTIONS}
        chatId={activeChatId}
        onChatIdChange={handleChatIdChange}
      />
    </div>
  )
}
