// Source: apps/onboarding-uzify/components/faq-section.tsx
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@atlas/ui';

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

export function FaqSection() {
  return (
    <section id="faq" className="mx-auto w-full max-w-2xl scroll-mt-20 px-6 py-16">
      <h2 className="mb-8 text-center text-2xl font-bold text-foreground sm:text-3xl">
        سوالات پرتکرار
      </h2>
      <Accordion type="single" collapsible className="rounded-xl border border-border bg-card px-2">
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
  );
}
