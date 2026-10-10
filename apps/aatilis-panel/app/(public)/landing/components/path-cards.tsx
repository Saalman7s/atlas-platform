// Source: apps/onboarding-uzify/components/path-cards.tsx
import { ArrowLeftRight, Code2, Globe, type LucideIcon } from 'lucide-react';
import { Badge, Card, CardContent } from '@atlas/ui';
import { cn } from '@/lib/utils';

type Path = {
  icon: LucideIcon;
  title: string;
  description: string;
  status: 'active' | 'soon';
};

const PATHS: Path[] = [
  {
    icon: Globe,
    title: 'وردپرس',
    description:
      'بگویید کسب‌وکارتان چیست؛ سایت وردپرسی واقعی‌تان روی زیرساخت آماده‌ی ما نصب می‌شود.',
    status: 'active',
  },
  {
    icon: Code2,
    title: 'کدنویسی اختصاصی',
    description: 'میزبانی پروژه‌ی خودتان (هر استکی) روی زیرساخت ما.',
    status: 'soon',
  },
  {
    icon: ArrowLeftRight,
    title: 'انتقال سایت فعلی',
    description: 'سایت‌تان جای دیگری است؟ بدون دردسر به یوزیفای منتقلش می‌کنیم.',
    status: 'soon',
  },
];

export function PathCards() {
  return (
    <section className="mx-auto w-full max-w-6xl px-6 py-16">
      <div className="mb-10 flex flex-col items-center gap-2 text-center">
        <h2 className="text-2xl font-bold text-foreground sm:text-3xl">
          هر مسیری که می‌خواهید
        </h2>
        <p className="max-w-md text-sm text-muted-foreground">
          هرجایی که هستید، یوزیفای راهی برای شروع دارد.
        </p>
      </div>

      <div className="grid gap-5 sm:grid-cols-3">
        {PATHS.map((path) => (
          <Card
            key={path.title}
            className={cn(
              'relative transition-shadow',
              path.status === 'active' && 'border-primary/30 shadow-md shadow-primary/5',
            )}
          >
            <CardContent className="flex flex-col gap-4 p-6">
              <div className="flex items-center justify-between">
                <div
                  className={cn(
                    'flex size-10 items-center justify-center rounded-lg',
                    path.status === 'active'
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted text-muted-foreground',
                  )}
                >
                  <path.icon className="size-5" />
                </div>
                <Badge
                  variant={path.status === 'active' ? 'primary' : 'secondary'}
                  appearance="light"
                >
                  {path.status === 'active' ? 'در دسترس' : 'به‌زودی'}
                </Badge>
              </div>
              <div className="flex flex-col gap-1.5">
                <h3 className="text-lg font-semibold text-foreground">
                  {path.title}
                </h3>
                <p className="text-sm text-muted-foreground">{path.description}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </section>
  );
}
