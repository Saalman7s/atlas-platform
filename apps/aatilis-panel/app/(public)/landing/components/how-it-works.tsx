// Source: apps/onboarding-uzify/components/how-it-works.tsx
const STEPS = [
  'ثبت‌نام می‌کنید و کسب‌وکارتان را معرفی می‌کنید.',
  'سایت وردپرسی واقعی‌تان روی یک زیردامنه‌ی موقت ساخته می‌شود.',
  'در پنل مدیریت، محتوا/طراحی را بررسی و تایید می‌کنید.',
  'هر وقت آماده بودید، دامنه‌ی خودتان را وصل می‌کنید.',
];

export function HowItWorks() {
  return (
    <section className="mx-auto w-full max-w-2xl px-6 py-16">
      <h2 className="mb-10 text-center text-2xl font-bold text-foreground sm:text-3xl">
        چطور کار می‌کند
      </h2>
      <ol className="relative flex flex-col gap-8">
        <div
          aria-hidden
          className="absolute top-4 bottom-4 right-4 w-px translate-x-1/2 bg-border"
        />
        {STEPS.map((step, i) => (
          <li key={step} className="relative flex items-start gap-4">
            <span className="relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground ring-4 ring-background">
              {i + 1}
            </span>
            <span className="pt-1.5 text-sm text-foreground">{step}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
