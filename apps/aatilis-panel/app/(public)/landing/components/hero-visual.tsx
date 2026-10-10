// Source: apps/onboarding-uzify/components/hero-visual.tsx
import { Sparkles } from 'lucide-react';
import { t } from '@/lib/i18n/server-t';

export function HeroVisual() {
  return (
    <div className="relative w-full max-w-md">
      <div
        aria-hidden
        className="absolute -inset-8 -z-10 rounded-[2rem] bg-primary/10 blur-2xl"
      />

      <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-xl shadow-zinc-950/5">
        <div className="flex items-center gap-1.5 border-b border-border bg-muted/60 px-4 py-3">
          <span className="size-2.5 rounded-full bg-zinc-300 dark:bg-zinc-700" />
          <span className="size-2.5 rounded-full bg-zinc-300 dark:bg-zinc-700" />
          <span className="size-2.5 rounded-full bg-zinc-300 dark:bg-zinc-700" />
          <div className="ms-3 flex h-6 flex-1 items-center rounded-md bg-background px-3 text-[11px] text-muted-foreground ltr:text-left">
            {t('landing.hero.visual.url')}
          </div>
        </div>

        <div className="flex flex-col gap-4 p-5">
          <div className="flex items-center justify-between">
            <div className="h-2.5 w-16 rounded-full bg-foreground/15" />
            <div className="flex gap-2">
              <div className="h-2.5 w-8 rounded-full bg-foreground/10" />
              <div className="h-2.5 w-8 rounded-full bg-foreground/10" />
              <div className="h-2.5 w-8 rounded-full bg-foreground/10" />
            </div>
          </div>

          <div className="flex flex-col gap-2.5 rounded-lg bg-gradient-to-br from-primary/15 to-primary/5 p-4">
            <div className="h-3 w-2/3 rounded-full bg-foreground/20" />
            <div className="h-2 w-full rounded-full bg-foreground/10" />
            <div className="h-2 w-4/5 rounded-full bg-foreground/10" />
            <div className="mt-1 h-7 w-24 rounded-md bg-primary/70" />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="flex flex-col gap-2 rounded-lg border border-border p-3">
              <div className="size-5 rounded-md bg-primary/25" />
              <div className="h-2 w-full rounded-full bg-foreground/10" />
            </div>
            <div className="flex flex-col gap-2 rounded-lg border border-border p-3">
              <div className="size-5 rounded-md bg-primary/25" />
              <div className="h-2 w-full rounded-full bg-foreground/10" />
            </div>
            <div className="flex flex-col gap-2 rounded-lg border border-border p-3">
              <div className="size-5 rounded-md bg-primary/25" />
              <div className="h-2 w-full rounded-full bg-foreground/10" />
            </div>
          </div>
        </div>
      </div>

      <div className="absolute -top-4 -right-4 flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground shadow-md">
        <Sparkles className="size-3.5 text-primary" />
        {t('landing.hero.visual.badge')}
        <span className="relative flex size-1.5">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary/60" />
          <span className="relative inline-flex size-1.5 rounded-full bg-primary" />
        </span>
      </div>
    </div>
  );
}
