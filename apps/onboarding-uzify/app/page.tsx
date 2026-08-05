import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@atlas/ui';
import { Badge } from '@atlas/ui';
import { Button } from '@atlas/ui';
import { Card, CardContent } from '@atlas/ui';

const PATHS = [
  {
    title: 'وردپرس',
    description:
      'بگویید کسب‌وکارتان چیست؛ سایت وردپرسی واقعی‌تان روی زیرساخت آماده‌ی ما نصب می‌شود.',
    status: 'active' as const,
  },
  {
    title: 'کدنویسی اختصاصی',
    description: 'میزبانی پروژه‌ی خودتان (هر استکی) روی زیرساخت ما.',
    status: 'soon' as const,
  },
  {
    title: 'انتقال سایت فعلی',
    description: 'سایت‌تان جای دیگری است؟ بدون دردسر به یوزیفای منتقلش می‌کنیم.',
    status: 'soon' as const,
  },
];

const PROOF_ITEMS = [
  'نصب واقعی وردپرس روی سرور — نه فقط یک رکورد در دیتابیس',
  'فایل‌منیجر کامل: آپلود، ویرایش، فشرده‌سازی، جستجو',
  'بکاپ و بازگردانی واقعی فایل و دیتابیس',
  'مدیریت دیتابیس با ورود خودکار، بدون نیاز به رمز جدا',
];

const FAQS = [
  {
    q: 'سایتم مال خودمه یا قفل یوزیفای؟',
    a: 'سایت شما یک نصب واقعی وردپرس است. فایل‌ها و دیتابیس در اختیار شما هستند و هر وقت خواستید می‌توانید آن‌ها را بردارید یا به میزبان دیگری منتقل کنید.',
  },
  {
    q: 'می‌تونم بعداً دامنه‌ی خودمو وصل کنم؟',
    a: 'بله. سایت شما ابتدا روی یک زیردامنه‌ی موقت بالا می‌آید تا طراحی و محتوا را بررسی و تایید کنید؛ هر وقت آماده بودید، دامنه‌ی خودتان را وصل می‌کنید.',
  },
  {
    q: 'پشتیبان‌گیری چطوره؟',
    a: 'بکاپ‌گیری از فایل و دیتابیس سایت‌تان به‌صورت واقعی از داخل پنل در دسترس است، و می‌توانید هر وقت لازم شد بازگردانی کنید.',
  },
];

export default function HomePage() {
  return (
    <main className="flex flex-col">
      {/* Hero */}
      <section className="flex flex-col items-center gap-6 px-6 py-20 text-center sm:py-28">
        <span className="text-sm font-medium text-primary">یوزیفای</span>
        <h1 className="max-w-2xl text-3xl font-bold text-foreground sm:text-5xl">
          ساخت و میزبانی سایت با هوش مصنوعی
        </h1>
        <p className="max-w-xl text-base text-muted-foreground sm:text-lg">
          بگویید کسب‌وکارتان چیست، سایتتان را با کمک هوش مصنوعی بسازید —
          روی وردپرس، با کدنویسی اختصاصی، یا با انتقال سایت فعلی‌تان.
        </p>
        <Button size="lg" disabled>
          شروع کنید (به‌زودی)
        </Button>
      </section>

      {/* سه مسیر */}
      <section className="mx-auto grid w-full max-w-5xl gap-5 px-6 py-10 sm:grid-cols-3">
        {PATHS.map((path) => (
          <Card key={path.title} className="relative">
            <CardContent className="flex flex-col gap-3 p-6">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-foreground">
                  {path.title}
                </h3>
                {path.status === 'soon' && (
                  <Badge variant="secondary" appearance="light">
                    به‌زودی
                  </Badge>
                )}
              </div>
              <p className="text-sm text-muted-foreground">{path.description}</p>
            </CardContent>
          </Card>
        ))}
      </section>

      {/* اثبات — چه چیزی واقعاً کار می‌کند */}
      <section className="mx-auto w-full max-w-3xl px-6 py-10">
        <h2 className="mb-6 text-center text-2xl font-bold text-foreground">
          چیزی که واقعاً کار می‌کند، نه فقط دموی زیبا
        </h2>
        <ul className="flex flex-col gap-3">
          {PROOF_ITEMS.map((item) => (
            <li
              key={item}
              className="flex items-start gap-3 rounded-lg border border-border bg-card p-4 text-sm text-foreground"
            >
              <span className="mt-0.5 text-primary">✓</span>
              {item}
            </li>
          ))}
        </ul>
      </section>

      {/* چطور کار می‌کند */}
      <section className="mx-auto w-full max-w-3xl px-6 py-10">
        <h2 className="mb-6 text-center text-2xl font-bold text-foreground">
          چطور کار می‌کند
        </h2>
        <ol className="flex flex-col gap-4">
          {[
            'ثبت‌نام می‌کنید و کسب‌وکارتان را معرفی می‌کنید.',
            'سایت وردپرسی واقعی‌تان روی یک زیردامنه‌ی موقت ساخته می‌شود.',
            'در پنل مدیریت، محتوا/طراحی را بررسی و تایید می‌کنید.',
            'هر وقت آماده بودید، دامنه‌ی خودتان را وصل می‌کنید.',
          ].map((step, i) => (
            <li key={step} className="flex items-start gap-4">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
                {i + 1}
              </span>
              <span className="pt-1 text-sm text-foreground">{step}</span>
            </li>
          ))}
        </ol>
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto w-full max-w-3xl px-6 py-10">
        <h2 className="mb-6 text-center text-2xl font-bold text-foreground">
          سوالات پرتکرار
        </h2>
        <Accordion type="single" collapsible>
          {FAQS.map((item, i) => (
            <AccordionItem key={item.q} value={`item-${i}`}>
              <AccordionTrigger className="text-start text-base font-medium">
                {item.q}
              </AccordionTrigger>
              <AccordionContent className="text-sm text-muted-foreground">
                {item.a}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </section>

      {/* CTA پایانی */}
      <section className="flex flex-col items-center gap-4 px-6 py-20 text-center">
        <h2 className="text-2xl font-bold text-foreground">
          آماده‌اید شروع کنید؟
        </h2>
        <Button size="lg" disabled>
          شروع کنید (به‌زودی)
        </Button>
        <a href="#faq" className="text-sm text-muted-foreground underline">
          سوال بیشتری دارید؟
        </a>
      </section>
    </main>
  );
}
