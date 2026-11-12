import { PageShell } from '@atlas/ui'
import { requireAuth } from '@/lib/current-user'
import { AiChat } from './components/ai-chat'

export const metadata = { title: 'دستیار هوشمند' }

const SUGGESTIONS = [
  { icon: 'calendar-tick', label: 'برنامه‌ی امروز و این هفته', prompt: 'برنامه‌ی کاری امروز و این هفته‌ام را با اولویت بچین.', mode: 'plan' as const },
  { icon: 'courthouse', label: 'جلسات نزدیک و آمادگی لازم', prompt: 'برای جلسات دادگاه سه روز آینده، چه مدارک و آمادگی‌ای لازم است؟ برای هر پرونده جداگانه بگو.' },
  { icon: 'bill', label: 'پرونده‌های چک', prompt: 'پرونده‌های مطالبه‌ی وجه چک دفتر را فهرست کن و برای هر کدام قدم بعدی پیشنهادی را بگو.' },
  { icon: 'document', label: 'پیش‌نویس لایحه', prompt: 'یک پیش‌نویس کوتاه لایحه‌ی دفاعیه برای پرونده‌ی تصرف عدوانی ملک مسکونی که جلسه‌اش نزدیک‌تر است بنویس.' },
  { icon: 'calendar-add', label: 'ثبت اقدام با یک جمله', prompt: '۲۸ آبان ساعت ۱۰ جلسه‌ی کارشناسی پرونده‌ی فسخ قرارداد پیمانکاری مؤسسه‌ی عمران توس را ثبت کن' },
  { icon: 'chart-simple', label: 'گزارش وضعیت دفتر', prompt: 'یک گزارش کوتاه مدیریتی از وضعیت پرونده‌های جاری دفتر بده: تعداد به تفکیک نوع دعوا و وضعیت، و سه پرونده‌ای که بیشترین توجه را لازم دارند.' },
]

export default async function AssistantPage() {
  await requireAuth()
  return (
    <PageShell
      title="دستیار هوشمند"
      description="برنامه‌ریزی روزانه، آمادگی جلسات و پرسش حقوقی — بر پایه‌ی پرونده‌ها و جلسات ثبت‌شده‌ی دفتر شما"
    >
      <AiChat title="دستیار هوشمند وکالت‌خانه" subtitle="متصل به پرونده‌ها و جلسات دفتر شما" suggestions={SUGGESTIONS} />
    </PageShell>
  )
}
