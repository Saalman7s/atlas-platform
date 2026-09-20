'use client';

// لایه‌ی حرکت مشترک اطلس — «پچ روی مترونیک، نه فورک مترونیک».
// Source (الگوی مصرف `motion/react`): packages/core/ui/components/ui/avatar-group.tsx
//
// چرا این‌جا و نه در اپ‌ها؟ `motion` فقط وابستگی مستقیم همین پکیج است
// (packages/core/ui/package.json → "motion": "12.34.0"). با node-linker=isolated این
// مونوریپو، اپ‌ها نمی‌توانند `motion/react` را مستقیم import کنند — رجوع به کامنت بالای
// apps/vakil-yar/components/layouts/bottom-nav/bottom-nav.tsx. پس هر چیزی که به motion
// نیاز دارد این‌جا نوشته و از `@atlas/ui` صادر می‌شود، و هیچ اپی motion را به
// package.json خودش اضافه نمی‌کند (نه واگرایی لاک‌فایل، نه نسخه‌ی دوم motion در باندل).
//
// ⚠️ دسترس‌پذیری: `prefers-reduced-motion: reduce` در دو لایه احترام گذاشته می‌شود —
//   ۱. JS (همین فایل): `useReducedMotion()` حرکت را کاملاً حذف می‌کند، نه «کوتاه‌تر».
//   ۲. CSS (packages/core/ui/styles/motion.css): انیمیشن/ترنزیشن‌های خالصِ CSS
//      (tw-animate-css، data-state رادیکس، active:scale) را هم خاموش می‌کند.
// یکی بدون دیگری کافی نیست؛ هر اپ باید فایل CSS را هم import کند.
import * as React from 'react';
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useReducedMotion as useMotionReducedMotion,
  type HTMLMotionProps,
  type Transition,
  type Variants,
} from 'motion/react';
import { cn } from '../../lib/utils';

/* ─────────────────────────────────────────────────────────────────────────────
 * توکن‌های حرکت — یک زبان زمانی واحد برای همه‌ی اپ‌ها
 * سقف‌ها از spec: ~۲۰۰ms برای ریز، ~۳۵۰ms برای بخش. محسوس، ولی نه کند.
 * ──────────────────────────────────────────────────────────────────────────── */
export const motionTokens = {
  duration: {
    /** بازخورد فوری: پرس/هاور */
    micro: 0.12,
    /** ریز: آیکون، نشان، تعویض متن */
    fast: 0.18,
    /** پیش‌فرض: کارت، ردیف، آیتم فهرست */
    base: 0.24,
    /** بخش/صفحه — سقف spec */
    section: 0.34,
  },
  /** easeOutExpo نرم — شروع سریع، نشستن آرام. حس «جاافتادن» می‌دهد نه «سُر خوردن» */
  ease: [0.16, 1, 0.3, 1] as [number, number, number, number],
  easeInOut: [0.65, 0, 0.35, 1] as [number, number, number, number],
  /** فاصله‌ی آبشاری بین آیتم‌های یک فهرست */
  stagger: 0.045,
  /** حداکثر تأخیر آبشاری — فهرست ۵۰ تایی نباید ۲.۵ ثانیه طول بکشد */
  staggerMax: 0.28,
  /** جابه‌جایی عمودی ورود (px) */
  rise: 10,
  /** جابه‌جایی افقی ورود (px) */
  slide: 18,
} as const;

/* ─────────────────────────────────────────────────────────────────────────────
 * پایه‌ها
 * ──────────────────────────────────────────────────────────────────────────── */

/**
 * `true` وقتی کاربر در سیستم‌عاملش حرکت را کم کرده است.
 * روی سرور و در اولین رندر `false` برمی‌گرداند (motion خودش `null` می‌دهد) — پس
 * کامپوننت‌ها باید «حرکت» را حالت پیش‌فرض و «بی‌حرکت» را استثنا بگیرند، نه برعکس.
 */
export function useReducedMotion(): boolean {
  return useMotionReducedMotion() === true;
}

/**
 * جهت متن صفحه. در همه‌ی اپ‌های اطلس `<html dir="rtl">` است (قاعده‌ی ۱۲
 * AGENT_TEMPLATE: جهت سراسری است، نه per-component) — پس snapshot سمت سرور هم
 * عمداً `rtl` است تا hydration mismatch ندهد.
 */
function subscribeToDirection(onChange: () => void): () => void {
  if (typeof MutationObserver === 'undefined') return () => {};
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['dir'] });
  return () => observer.disconnect();
}

export function useDirection(): 'rtl' | 'ltr' {
  return React.useSyncExternalStore(
    subscribeToDirection,
    () => (document.documentElement.dir === 'ltr' ? 'ltr' : 'rtl'),
    () => 'rtl' as const,
  );
}

/**
 * علامت محور X برای «از سمت شروع بیا».
 * RTL → سمت شروع راست است (x مثبت)؛ LTR → چپ (x منفی).
 * بدون این، هر انیمیشن اسلاید در فارسی از سمت غلط می‌آید.
 */
export function useStartSign(): 1 | -1 {
  return useDirection() === 'rtl' ? 1 : -1;
}

/**
 * Provider حرکت — یک‌بار بالای درخت داشبورد.
 * `reducedMotion="user"` باعث می‌شود motion خودش هم transform/layout را برای کاربرِ
 * reduce خاموش کند؛ لایه‌ی دوم روی `useReducedMotion()` همین فایل سوار است.
 */
export function MotionProvider({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

/* ─────────────────────────────────────────────────────────────────────────────
 * variants آماده
 * ──────────────────────────────────────────────────────────────────────────── */

// `distance: number` صریح لازم است: motionTokens با `as const` تعریف شده، پس
// `motionTokens.rise` تایپ لیترال `10` دارد و مقدار پیش‌فرض، پارامتر را به همان
// لیترال تنگ می‌کند — آن‌وقت فراخوانی با هر عدد دیگری خطای تایپ می‌دهد.
export function fadeRiseVariants(distance: number = motionTokens.rise, reduced = false): Variants {
  return {
    hidden: reduced ? { opacity: 1, y: 0 } : { opacity: 0, y: distance },
    visible: {
      opacity: 1,
      y: 0,
      transition: reduced
        ? { duration: 0 }
        : { duration: motionTokens.duration.base, ease: motionTokens.ease },
    },
    exit: reduced
      ? { opacity: 1 }
      : { opacity: 0, y: -distance / 2, transition: { duration: motionTokens.duration.fast } },
  };
}

// همان دلیل بالا — بدون `: number` تایپ پارامتر لیترال `0.045` می‌شود.
export function staggerContainerVariants(gap: number = motionTokens.stagger, reduced = false): Variants {
  return {
    hidden: {},
    visible: {
      transition: reduced
        ? { staggerChildren: 0, delayChildren: 0 }
        : { staggerChildren: gap, delayChildren: 0.02 },
    },
    exit: {},
  };
}

/* ─────────────────────────────────────────────────────────────────────────────
 * کامپوننت‌ها
 * ──────────────────────────────────────────────────────────────────────────── */

export interface FadeInProps extends Omit<HTMLMotionProps<'div'>, 'initial' | 'animate' | 'variants'> {
  /** تأخیر شروع (ثانیه) */
  delay?: number;
  /** جابه‌جایی عمودی ورود؛ `0` یعنی فقط fade */
  y?: number;
  duration?: number;
  children?: React.ReactNode;
}

/** ورود نرم یک بلوک — fade + بالا آمدن کوتاه */
export function FadeIn({ delay = 0, y = motionTokens.rise, duration, className, children, ...props }: FadeInProps) {
  const reduced = useReducedMotion();
  if (reduced) {
    return (
      <div className={className} {...(props as React.ComponentProps<'div'>)}>
        {children}
      </div>
    );
  }
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: duration ?? motionTokens.duration.base, ease: motionTokens.ease, delay }}
      {...props}
    >
      {children}
    </motion.div>
  );
}

export interface SlideInProps extends FadeInProps {
  /** از کدام لبه بیاید — منطقی (RTL-aware)، نه چپ/راست فیزیکی */
  from?: 'start' | 'end' | 'top' | 'bottom';
  distance?: number;
}

/** ورود از یک لبه — در RTL خودبه‌خود از سمت درست می‌آید */
export function SlideIn({
  from = 'start',
  distance = motionTokens.slide,
  delay = 0,
  duration,
  className,
  children,
  ...props
}: SlideInProps) {
  const reduced = useReducedMotion();
  const startSign = useStartSign();

  if (reduced) {
    return (
      <div className={className} {...(props as React.ComponentProps<'div'>)}>
        {children}
      </div>
    );
  }

  const offset =
    from === 'start'
      ? { x: startSign * distance }
      : from === 'end'
        ? { x: -startSign * distance }
        : from === 'top'
          ? { y: -distance }
          : { y: distance };

  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, ...offset }}
      animate={{ opacity: 1, x: 0, y: 0 }}
      transition={{ duration: duration ?? motionTokens.duration.section, ease: motionTokens.ease, delay }}
      {...props}
    >
      {children}
    </motion.div>
  );
}

export interface StaggerProps extends Omit<HTMLMotionProps<'div'>, 'initial' | 'animate' | 'variants'> {
  /** فاصله‌ی بین فرزندان (ثانیه) */
  gap?: number;
  children?: React.ReactNode;
}

/**
 * ظرف آبشاری — هر `<StaggerItem>` داخلش با فاصله وارد می‌شود.
 * برای فهرست‌ها و شبکه‌های کارت. فرزند باید `<StaggerItem>` باشد وگرنه اثری ندارد.
 *
 * فاصله خودبه‌خود فشرده می‌شود تا کل آبشار از `motionTokens.staggerMax` بیشتر
 * نشود: با gap ثابت، فهرست ۵۰ تایی ۲.۲۵ ثانیه طول می‌کشید و آخرین ردیف‌ها بعد از
 * اینکه کاربر شروع به خواندن کرده بود می‌آمدند — که دیگر «نرم» نیست، «کند» است.
 */
export function Stagger({ gap = motionTokens.stagger, className, children, ...props }: StaggerProps) {
  const reduced = useReducedMotion();
  const count = React.Children.count(children);
  if (reduced) {
    return (
      <div className={className} {...(props as React.ComponentProps<'div'>)}>
        {children}
      </div>
    );
  }
  const effectiveGap = count > 1 ? Math.min(gap, motionTokens.staggerMax / (count - 1)) : gap;
  return (
    <motion.div
      className={className}
      initial="hidden"
      animate="visible"
      variants={staggerContainerVariants(effectiveGap)}
      {...props}
    >
      {children}
    </motion.div>
  );
}

export interface StaggerItemProps extends Omit<HTMLMotionProps<'div'>, 'variants'> {
  y?: number;
  children?: React.ReactNode;
}

export function StaggerItem({ y = motionTokens.rise, className, children, ...props }: StaggerItemProps) {
  const reduced = useReducedMotion();
  if (reduced) {
    return (
      <div className={className} {...(props as React.ComponentProps<'div'>)}>
        {children}
      </div>
    );
  }
  return (
    <motion.div className={className} variants={fadeRiseVariants(y)} {...props}>
      {children}
    </motion.div>
  );
}

/** پاپ کوتاه — برای نشان، شمارنده، آیتمی که تازه اضافه شده */
export function Pop({ delay = 0, className, children, ...props }: FadeInProps) {
  const reduced = useReducedMotion();
  if (reduced) {
    return (
      <div className={className} {...(props as React.ComponentProps<'div'>)}>
        {children}
      </div>
    );
  }
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, scale: 0.88 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: motionTokens.duration.fast, ease: motionTokens.ease, delay }}
      {...props}
    >
      {children}
    </motion.div>
  );
}

/**
 * انتقال نرم بین حالت‌ها (لودینگ ↔ خالی ↔ محتوا) — بدون پرش ارتفاع.
 * `stateKey` هر وقت عوض شود، محتوای قبلی fade-out و جدید fade-in می‌شود.
 */
export function StateTransition({
  stateKey,
  className,
  children,
}: {
  stateKey: string;
  className?: string;
  children: React.ReactNode;
}) {
  const reduced = useReducedMotion();
  if (reduced) return <div className={className}>{children}</div>;
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={stateKey}
        className={className}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -6 }}
        transition={{ duration: motionTokens.duration.fast, ease: motionTokens.ease }}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}

/**
 * عددی که به‌جای پرش، به مقدار تازه می‌رسد. برای KPI و درصد پیشرفت.
 * قالب‌بندی (جداکننده‌ی هزارگان، رقم فارسی) با `format` بیرون داده می‌شود تا این
 * کامپوننت هیچ فرضی درباره‌ی locale نکند.
 */
export function AnimatedNumber({
  value,
  format = (n: number) => String(Math.round(n)),
  className,
  duration = 0.5,
}: {
  value: number;
  format?: (n: number) => string;
  className?: string;
  duration?: number;
}) {
  const reduced = useReducedMotion();
  const [display, setDisplay] = React.useState(value);
  const fromRef = React.useRef(value);

  React.useEffect(() => {
    if (reduced) {
      setDisplay(value);
      fromRef.current = value;
      return;
    }
    const from = fromRef.current;
    if (from === value) return;
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / (duration * 1000));
      // easeOutCubic — بدون وابستگی به motion برای یک عدد ساده
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(from + (value - from) * eased);
      if (t < 1) frame = requestAnimationFrame(tick);
      else fromRef.current = value;
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, duration, reduced]);

  return <span className={className}>{format(reduced ? value : display)}</span>;
}

/** نوار پیشرفت متحرک — `value` بین ۰ تا ۱۰۰ */
export function AnimatedProgress({
  value,
  className,
  barClassName,
  'aria-label': ariaLabel,
}: {
  value: number;
  className?: string;
  barClassName?: string;
  'aria-label'?: string;
}) {
  const reduced = useReducedMotion();
  const startSign = useStartSign();
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div
      role="progressbar"
      aria-valuenow={Math.round(clamped)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={ariaLabel}
      className={cn('relative h-1.5 w-full overflow-hidden rounded-full bg-muted', className)}
    >
      <motion.div
        className={cn('absolute inset-y-0 rounded-full bg-primary', barClassName)}
        style={{ [startSign === 1 ? 'right' : 'left']: 0 }}
        initial={reduced ? false : { width: 0 }}
        animate={{ width: `${clamped}%` }}
        transition={reduced ? { duration: 0 } : { duration: 0.6, ease: motionTokens.ease }}
      />
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
 * صادرات مجدد motion — تا اپ‌ها بدون افزودن `motion` به package.json خودشان
 * بتوانند از `<m.div>` و `<AnimatePresence>` استفاده کنند.
 * ──────────────────────────────────────────────────────────────────────────── */
export { AnimatePresence, motion as m };
export type { Transition, Variants, HTMLMotionProps };
