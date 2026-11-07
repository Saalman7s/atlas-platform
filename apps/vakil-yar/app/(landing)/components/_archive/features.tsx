// بایگانی‌شده ۱۴۰۵/۰۷/۲۲ (VKL-M2): بخش امکانات (شبکه‌ی ۸ امکان آماده). با بخش دوم در شبکه‌ی
// ماژول‌های audience.tsx ادغام شد — docs/vakil-yar/features/landing-redesign.md.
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

// تم روشن (۱۴۰۵/۰۷/۲۲، سبک شبکه‌ی محصولات clickup.com): خانه‌های جداشده با خط ۱px، بی سایه.
export function FeaturesSection() {
  return (
    <section id="features" className="scroll-mt-20 py-20 md:py-28">
      <div className="container mx-auto max-w-6xl px-4">
        <h2 className="mb-4 text-center text-3xl font-extrabold leading-[1.3] text-[var(--lk-ink)] md:text-5xl">
          همین امروز <span className="text-[var(--lk-ink-muted)]/80">آماده‌ی استفاده</span>
        </h2>
        <p className="mb-14 text-center text-lg text-[var(--lk-ink-muted)]">
          نه پوسته، نه «به‌زودی» — همه‌ی امکانات این بخش همین حالا در محصول کار می‌کنند.
        </p>

        <div className="grid overflow-hidden rounded-2xl border border-[var(--lk-line)] sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((f) => (
            <div
              key={f.title}
              className="-mb-px -ms-px border-b border-s border-[var(--lk-line)] p-7 transition-colors hover:bg-[var(--lk-paper-alt)]"
            >
              <f.icon className="mb-5 size-7 text-[var(--lk-ink)]" strokeWidth={1.6} />
              <h3 className="mb-2 font-bold text-[var(--lk-ink)]">{f.title}</h3>
              <p className="text-sm leading-relaxed text-[var(--lk-ink-muted)]">{f.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
