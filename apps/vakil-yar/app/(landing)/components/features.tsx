// امکانات — بند ۵ ردیف ۴ سند. فهرست عمداً فقط از ماژول‌های تکمیل‌شده‌ی اسپرینت ۱ پر
// شده (نه ده‌ها صفحه‌ی «به‌زودی» محصول) — قاعده‌ی سخت spec: «فقط چیزی را تبلیغ کن که
// واقعاً کار می‌کند». هر آیتم را عیناً با ماژول واقعی مطابقت بده، از خودت اضافه نکن.
import {
  Briefcase,
  Calendar,
  MessageSquareText,
  ListChecks,
  Wallet,
  BarChart3,
  FileSignature,
  Users,
} from 'lucide-react'

const FEATURES = [
  { icon: Briefcase, title: 'مدیریت پرونده با ۱۶ فیلد', desc: 'شماره بایگانی، مجتمع قضایی، سمت در پرونده، شهر، سال ورود/مختومه و ده‌ها فیلد دیگر — همه در یک فرم.' },
  { icon: Calendar, title: 'تقویم جلالی جلسات', desc: 'جلسات دادگاه، مهلت پرونده و اقدامات مهلت‌دار در یک نمای ماهانه‌ی شمسی.' },
  { icon: MessageSquareText, title: 'یادآوری پیامکی', desc: 'اطلاع‌رسانی خودکار جلسه و مهلت به موکل، بدون تماس تلفنی دستی.' },
  { icon: ListChecks, title: 'چک‌لیست و درصد پیشرفت', desc: 'سرپرست اقدام تعریف می‌کند، کارآموز تیک می‌زند، درصد پیشرفت برای هر دو زنده به‌روز می‌شود.' },
  { icon: Wallet, title: 'حساب مالی', desc: 'حساب شخصی برای وکیل مستقل، حساب یکپارچه‌ی دفتر و پرسنل برای سرپرست.' },
  { icon: BarChart3, title: 'آنالیز نموداری پرونده', desc: 'تفکیک پرونده‌ها بر اساس نوع دعوا، مجتمع، شهر، وضعیت و نتیجه.' },
  { icon: FileSignature, title: 'سربرگ و مهر', desc: 'سربرگ پیش‌فرض آماده یا بارگذاری سربرگ و مهر اختصاصی برای خروجی چاپی.' },
  { icon: Users, title: 'دسترسی منشی', desc: 'سرپرست برای منشی دفتر دقیقاً همان قابلیت‌هایی را می‌دهد که لازم دارد، نه بیشتر.' },
]

export function FeaturesSection() {
  return (
    <section id="features" className="scroll-mt-20 py-16 md:py-24">
      <div className="container mx-auto max-w-6xl px-4">
        <h2 className="mb-3 text-center text-2xl font-bold text-[var(--lk-cream)] md:text-3xl">
          همین امروز آماده‌ی استفاده
        </h2>
        <p className="mb-12 text-center text-[var(--lk-cream)]/60">
          نه پوسته، نه «به‌زودی» — همه‌ی امکانات این بخش همین حالا در محصول کار می‌کنند.
        </p>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((f) => (
            <div
              key={f.title}
              className="rounded-2xl border border-[var(--lk-cream)]/10 bg-[var(--lk-navy-elevated)] p-6 transition-colors hover:border-[var(--lk-gold)]/40"
            >
              <div className="mb-4 flex size-11 items-center justify-center rounded-xl bg-[var(--lk-gold)]/15">
                <f.icon className="size-5 text-[var(--lk-gold)]" />
              </div>
              <h3 className="mb-2 font-bold text-[var(--lk-cream)]">{f.title}</h3>
              <p className="text-sm leading-relaxed text-[var(--lk-cream)]/65">{f.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
