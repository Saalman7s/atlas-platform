'use client';

import { ReactNode, useEffect, useState } from 'react';
import { animate, motion, useDragControls, useMotionValue, useTransform } from 'motion/react';
import type { PanInfo } from 'motion/react';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet';

interface AdaptiveSheetProps {
  trigger: ReactNode;
  children: ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Extra classes applied to SheetContent — use for desktop width/sizing (e.g. "sm:w-[500px]") */
  desktopClassName?: string;
  contentClassName?: string;
  close?: boolean;
  /** Shown in a shared header bar across all sheets (notifications/chat/workspace...) */
  title: string;
}

const SPRING = { type: 'spring' as const, stiffness: 500, damping: 45 };
const COLLAPSED_RATIO = 0.1; // 10% of viewport height stays hidden below the fold when collapsed
const DISMISS_MARGIN = 90;
const FLING_VELOCITY = 800;

/**
 * Sheet that behaves like a normal side panel on desktop, and like a native
 * mobile bottom sheet on small screens: opens at 90% height, drag the handle
 * up to expand fullscreen, drag down to collapse/dismiss. Shared by
 * notifications/chat/workspace-switcher so the mobile interaction stays
 * consistent across the app.
 */
export function AdaptiveSheet({
  trigger,
  children,
  open: openProp,
  onOpenChange: onOpenChangeProp,
  desktopClassName,
  contentClassName,
  close = true,
  title,
}: AdaptiveSheetProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = openProp ?? internalOpen;
  const setOpen = onOpenChangeProp ?? setInternalOpen;

  // Matches the sm: breakpoint used by this component's own layout classes —
  // the drag-to-expand/dismiss gesture only makes sense on the mobile bottom sheet.
  const [isDesktop, setIsDesktop] = useState(
    () => typeof window !== 'undefined' && window.innerWidth >= 640,
  );

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 640px)');
    const update = () => setIsDesktop(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  const [collapsedY, setCollapsedY] = useState(() =>
    typeof window !== 'undefined' ? window.innerHeight * COLLAPSED_RATIO : 0,
  );

  useEffect(() => {
    const handleResize = () => setCollapsedY(window.innerHeight * COLLAPSED_RATIO);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const dragControls = useDragControls();
  const y = useMotionValue(isDesktop ? 0 : collapsedY);
  // بدون این، وقتی شیت با translateY پایین کشیده می‌شود، ارتفاع باکس همچنان
  // ۱۰۰٪ می‌ماند و همون مقدار جابه‌جایی از پایینِ صفحه بیرون می‌زند — دقیقاً
  // همان بخشی که دکمه‌های پایین شیت (ارسال، اکشن‌ها) در آن قرار دارند.
  // ارتفاع را هم به همان اندازه کم می‌کنیم تا لبه‌ی پایین باکس همیشه روی
  // لبه‌ی پایین صفحه بماند.
  const collapsedHeight = useTransform(y, (v) => `calc(100dvh - ${v}px)`);

  useEffect(() => {
    if (open) {
      y.set(isDesktop ? 0 : collapsedY);
    }
    // Reset to the collapsed (or desktop-neutral) snap point every time the sheet opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, isDesktop]);

  const closeSheet = () => {
    setOpen(false);
    requestAnimationFrame(() => y.set(isDesktop ? 0 : collapsedY));
  };

  const handleDragEnd = (_: PointerEvent | MouseEvent | TouchEvent, info: PanInfo) => {
    const current = y.get();
    const velocity = info.velocity.y;

    if ((velocity > FLING_VELOCITY && current > 20) || current > collapsedY + DISMISS_MARGIN) {
      closeSheet();
      return;
    }
    if (velocity < -FLING_VELOCITY || current < collapsedY / 2) {
      animate(y, 0, SPRING);
      return;
    }
    animate(y, collapsedY, SPRING);
  };

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>{trigger}</SheetTrigger>
      <SheetContent
        side="right"
        close={false}
        className={cn(
          'p-0 gap-0 flex flex-col',
          'max-sm:!inset-x-0 max-sm:!inset-y-auto max-sm:!bottom-0 max-sm:!top-auto max-sm:!w-full max-sm:!h-[100dvh]',
          'max-sm:!bg-transparent max-sm:!shadow-none max-sm:!border-0 max-sm:!rounded-none',
          'max-sm:data-[state=open]:!slide-in-from-bottom max-sm:data-[state=open]:!slide-in-from-left-0',
          'max-sm:data-[state=closed]:!slide-out-to-bottom max-sm:data-[state=closed]:!slide-out-to-left-0',
          'sm:inset-5 sm:start-auto sm:h-auto sm:rounded-lg sm:max-w-none',
          desktopClassName,
        )}
      >
        <motion.div
          className={cn(
            // "grow" فقط برای دسکتاپ — روی موبایل با ارتفاع inline (که خودمون
            // بر اساس y محاسبه می‌کنیم) در تضاد بود: grow با flex-grow:1
            // باکس رو دوباره تا کل ارتفاع کانتینر بزرگ می‌کرد و ارتفاع محاسبه‌شده
            // را بی‌اثر می‌کرد.
            'relative flex flex-col overflow-hidden bg-background sm:grow',
            'max-sm:rounded-t-2xl max-sm:border-t max-sm:border-border max-sm:shadow-2xl',
            'sm:rounded-lg',
            contentClassName,
          )}
          style={{ y, height: isDesktop ? undefined : collapsedHeight }}
          drag={isDesktop ? false : 'y'}
          dragControls={dragControls}
          dragListener={false}
          dragConstraints={{ top: 0, bottom: collapsedY + DISMISS_MARGIN + 60 }}
          dragElastic={{ top: 0.05, bottom: 0.15 }}
          onDragEnd={handleDragEnd}
        >
          <div
            onPointerDown={(e) => !isDesktop && dragControls.start(e)}
            className="mx-auto mt-2.5 mb-1 h-1 w-10 shrink-0 touch-none rounded-full bg-muted-foreground/30 cursor-grab active:cursor-grabbing sm:hidden"
          />
          {close && (
            <button
              type="button"
              onClick={closeSheet}
              className="absolute end-4 top-4 z-10 flex size-7 items-center justify-center rounded-full border border-border bg-background/80 text-muted-foreground opacity-80 transition-opacity hover:opacity-100 hover:bg-accent"
            >
              <X className="size-4" />
              <span className="sr-only">بستن</span>
            </button>
          )}
          <div className="shrink-0 py-4 ps-14 pe-14">
            <SheetTitle className="text-center text-base font-semibold text-foreground">
              {title}
            </SheetTitle>
          </div>
          {children}
        </motion.div>
      </SheetContent>
    </Sheet>
  );
}
