// Source: apps/onboarding-uzify/components/proof-section.tsx
import { DatabaseZap, FolderCog, HardDriveDownload, ServerCog, type LucideIcon } from 'lucide-react';

type ProofItem = {
  icon: LucideIcon;
  text: string;
};

const PROOF_ITEMS: ProofItem[] = [
  {
    icon: ServerCog,
    text: 'نصب واقعی وردپرس روی سرور — نه فقط یک رکورد در دیتابیس',
  },
  {
    icon: FolderCog,
    text: 'فایل‌منیجر کامل: آپلود، ویرایش، فشرده‌سازی، جستجو',
  },
  {
    icon: HardDriveDownload,
    text: 'بکاپ و بازگردانی واقعی فایل و دیتابیس',
  },
  {
    icon: DatabaseZap,
    text: 'مدیریت دیتابیس با ورود خودکار، بدون نیاز به رمز جدا',
  },
];

export function ProofSection() {
  return (
    <section className="bg-muted/40 py-16">
      <div className="mx-auto w-full max-w-3xl px-6">
        <h2 className="mb-2 text-center text-2xl font-bold text-foreground sm:text-3xl">
          چیزی که واقعاً کار می‌کند
        </h2>
        <p className="mb-10 text-center text-sm text-muted-foreground">
          نه فقط دموی زیبا؛ این‌ها امروز از داخل پنل در دسترس‌اند.
        </p>
        <ul className="grid gap-4 sm:grid-cols-2">
          {PROOF_ITEMS.map((item) => (
            <li
              key={item.text}
              className="flex items-start gap-3.5 rounded-xl border border-border bg-card p-4 shadow-xs shadow-zinc-950/5"
            >
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <item.icon className="size-4.5" />
              </span>
              <span className="pt-1.5 text-sm text-foreground">{item.text}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
