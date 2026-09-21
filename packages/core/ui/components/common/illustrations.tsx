'use client';

// گرافیک درون‌خطی حالت‌های خالی / به‌زودی / خطا — یک زبان بصری واحد برای همه‌ی اپ‌ها.
//
// چرا SVG درون‌خطی و نه فایل تصویری؟ `EmptyState` پیشین به
// `/media/illustrations/<n>.svg` وصل بود: هر اپ باید فایل را در public خودش داشته
// باشد، رنگ‌ها در خود فایل ثابت‌اند، و برای حالت تاریک یک فایل دوم (`-dark.svg`) و
// یک `dark:hidden` لازم است. این‌جا همه‌چیز `currentColor` و توکن مترونیک است —
// یک کد، هر دو تم، بدون دارایی استاتیک و بدون درخواست شبکه.
//
// قاعده‌ی ۶ AGENT_TEMPLATE (رنگ از design token): هیچ hex‌ای در این فایل نیست —
// یا `currentColor` است یا `var(--<token>)`.
//
// ⚠️ تله‌ای که یک‌بار افتادیم، دوباره نیفتید:
// روی یک المانِ واحد، `className="text-background"` مقدار `color` را عوض می‌کند،
// پس **هم** `fill="currentColor"` و **هم** `stroke="currentColor"` همان رنگ
// می‌شوند و خط دور کاملاً محو می‌شود (سفید روی سفید). برای شکلی که «پرشده با
// رنگ A، خط دور با رنگ B» می‌خواهد:
//     fill="var(--background)"  +  stroke="currentColor"
// یعنی fill از متغیر توکن، و currentColor آزاد می‌ماند تا از `<Art>` رنگ
// `text-muted-foreground` را برای خط دور بیاورد.
// کلاس `text-*` فقط روی `<g>`هایی درست است که فقط fill دارند (مثل گروه primary).
import * as React from 'react';
import { cn } from '../../lib/utils';

export type IllustrationName =
  | 'cases'
  | 'clients'
  | 'finance'
  | 'checklist'
  | 'staff'
  | 'calendar'
  | 'sessions'
  | 'documents'
  | 'chat'
  | 'chart'
  | 'search'
  | 'inbox'
  | 'lock'
  | 'serverError'
  | 'comingSoon';

/** ظرف مشترک — viewBox و خصوصیات قلم یکدست برای همه‌ی طرح‌ها */
function Art({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <svg
      viewBox="0 0 200 150"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      role="presentation"
      aria-hidden="true"
      className={cn('h-auto w-full max-w-[200px] text-muted-foreground', className)}
    >
      {children}
    </svg>
  );
}

/** سایه‌ی زمین — همه‌ی طرح‌ها روی یک «کف» مشترک می‌نشینند */
function Ground({ rx = 58 }: { rx?: number }) {
  return <ellipse cx="100" cy="134" rx={rx} ry="6" fill="currentColor" className="text-foreground/[0.06]" />;
}

/** بستر نرم پشت طرح — عمق می‌دهد بدون اینکه رنگ اضافه کند */
function Backdrop() {
  return <circle cx="100" cy="70" r="52" fill="currentColor" className="text-muted/40" />;
}

/* ── پرونده‌ها ─────────────────────────────────────────────────────────────── */
function CasesArt() {
  return (
    <Art>
      <Backdrop />
      <Ground />
      {/* دو برگ پرونده که از پوشه بیرون زده‌اند */}
      <rect
        x="68"
        y="30"
        width="66"
        height="52"
        rx="6"
        fill="var(--background)"
        stroke="currentColor"
        strokeWidth="2.5"
        transform="rotate(-7 101 56)"
      />
      <path d="M80 46h30M80 56h38M80 66h22" stroke="currentColor" strokeWidth="2.5" transform="rotate(-7 101 56)" opacity="0.5" />
      {/* بدنه‌ی پوشه */}
      <path
        d="M34 52h36l10 12h46a8 8 0 0 1 8 8v42a8 8 0 0 1-8 8H34a8 8 0 0 1-8-8V60a8 8 0 0 1 8-8z"
        fill="var(--background)"
        stroke="currentColor"
        strokeWidth="2.5"
      />
      {/* لبه‌ی جلوی پوشه — کمی روشن‌تر تا عمق بدهد */}
      <path
        d="M26 76h148l-9 40a8 8 0 0 1-8 6H43a8 8 0 0 1-8-6z"
        fill="var(--muted)"
        stroke="currentColor"
        strokeWidth="2.5"
      />
      {/* نشان تأیید — تنها عنصر رنگی */}
      <g className="text-primary">
        <circle cx="152" cy="46" r="15" fill="currentColor" />
        <path d="M145 46.5l4.5 4.5 9-9" stroke="currentColor" strokeWidth="2.75" className="text-primary-foreground" />
      </g>
    </Art>
  );
}

/* ── موکلین ────────────────────────────────────────────────────────────────── */
function ClientsArt() {
  return (
    <Art>
      <Backdrop />
      <Ground />
      <rect
        x="36"
        y="42"
        width="128"
        height="72"
        rx="10"
        fill="var(--background)"
        stroke="currentColor"
        strokeWidth="2.5"
      />
      {/* قاب عکس */}
      <circle cx="70" cy="70" r="14" stroke="currentColor" strokeWidth="2.5" />
      <path d="M70 68a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11z" fill="currentColor" opacity="0.55" />
      <path d="M59.5 82a11.5 11.5 0 0 1 21 0" stroke="currentColor" strokeWidth="2.5" />
      {/* خطوط اطلاعات */}
      <path d="M96 60h52M96 72h40M96 84h30" stroke="currentColor" strokeWidth="2.5" opacity="0.45" />
      <g className="text-primary">
        <rect x="36" y="42" width="6" height="72" rx="3" fill="currentColor" />
        <circle cx="152" cy="100" r="13" fill="currentColor" />
        <path d="M152 94.5v11M146.5 100h11" stroke="currentColor" strokeWidth="2.5" className="text-primary-foreground" />
      </g>
    </Art>
  );
}

/* ── مالی ──────────────────────────────────────────────────────────────────── */
function FinanceArt() {
  return (
    <Art>
      <Backdrop />
      <Ground />
      <rect x="40" y="86" width="26" height="34" rx="5" fill="var(--muted)" stroke="currentColor" strokeWidth="2.5" />
      <rect x="76" y="62" width="26" height="58" rx="5" fill="var(--background)" stroke="currentColor" strokeWidth="2.5" />
      <g className="text-primary">
        <rect x="112" y="40" width="26" height="80" rx="5" fill="currentColor" />
      </g>
      <rect x="148" y="74" width="20" height="46" rx="5" fill="var(--muted)" stroke="currentColor" strokeWidth="2.5" />
      {/* روند صعودی */}
      <path d="M46 78l36-22 30 14 34-32" stroke="currentColor" strokeWidth="2.5" opacity="0.45" />
      <g className="text-primary">
        <circle cx="146" cy="38" r="6" fill="currentColor" />
      </g>
    </Art>
  );
}

/* ── چک‌لیست / اقدامات ─────────────────────────────────────────────────────── */
function ChecklistArt() {
  return (
    <Art>
      <Backdrop />
      <Ground />
      <rect
        x="50"
        y="30"
        width="100"
        height="94"
        rx="10"
        fill="var(--background)"
        stroke="currentColor"
        strokeWidth="2.5"
      />
      {/* گیره‌ی بالای تخته */}
      <rect x="84" y="20" width="32" height="18" rx="6" fill="var(--muted)" stroke="currentColor" strokeWidth="2.5" />
      {/* دو مورد انجام‌شده */}
      <g className="text-primary">
        <rect x="64" y="52" width="16" height="16" rx="5" fill="currentColor" />
        <path d="M68 60l3 3 6-6.5" stroke="currentColor" strokeWidth="2.5" className="text-primary-foreground" />
        <rect x="64" y="76" width="16" height="16" rx="5" fill="currentColor" />
        <path d="M68 84l3 3 6-6.5" stroke="currentColor" strokeWidth="2.5" className="text-primary-foreground" />
      </g>
      <path d="M88 60h44M88 84h36" stroke="currentColor" strokeWidth="2.5" opacity="0.35" />
      {/* یک مورد باقی‌مانده */}
      <rect x="64" y="100" width="16" height="16" rx="5" stroke="currentColor" strokeWidth="2.5" />
      <path d="M88 108h30" stroke="currentColor" strokeWidth="2.5" opacity="0.55" />
    </Art>
  );
}

/* ── کارکنان ───────────────────────────────────────────────────────────────── */
function StaffArt() {
  return (
    <Art>
      <Backdrop />
      <Ground />
      {/* نفر پشتی */}
      <g opacity="0.45">
        <circle cx="64" cy="62" r="14" stroke="currentColor" strokeWidth="2.5" fill="currentColor" fillOpacity="0.08" />
        <path d="M40 112a24 24 0 0 1 48 0" stroke="currentColor" strokeWidth="2.5" />
      </g>
      <g opacity="0.45">
        <circle cx="136" cy="62" r="14" stroke="currentColor" strokeWidth="2.5" fill="currentColor" fillOpacity="0.08" />
        <path d="M112 112a24 24 0 0 1 48 0" stroke="currentColor" strokeWidth="2.5" />
      </g>
      {/* نفر جلویی — رنگی */}
      <circle cx="100" cy="56" r="19" fill="var(--background)" stroke="currentColor" strokeWidth="2.5" />
      <g className="text-primary">
        <circle cx="100" cy="51" r="7.5" fill="currentColor" />
        <path d="M86 68.5a15 15 0 0 1 28 0" stroke="currentColor" strokeWidth="2.5" />
      </g>
      <path d="M70 120a30 30 0 0 1 60 0" fill="var(--background)" stroke="currentColor" strokeWidth="2.5" />
      <g className="text-primary">
        <circle cx="132" cy="98" r="12" fill="currentColor" />
        <path d="M127 98.5l3.5 3.5 7-7" stroke="currentColor" strokeWidth="2.5" className="text-primary-foreground" />
      </g>
    </Art>
  );
}

/* ── تقویم ─────────────────────────────────────────────────────────────────── */
function CalendarArt() {
  return (
    <Art>
      <Backdrop />
      <Ground />
      <rect
        x="42"
        y="38"
        width="116"
        height="88"
        rx="10"
        fill="var(--background)"
        stroke="currentColor"
        strokeWidth="2.5"
      />
      <path d="M42 62h116" stroke="currentColor" strokeWidth="2.5" />
      <g className="text-primary">
        <path d="M42 48a10 10 0 0 1 10-10h96a10 10 0 0 1 10 10v14H42z" fill="currentColor" />
      </g>
      <path d="M68 30v14M132 30v14" stroke="currentColor" strokeWidth="3" className="text-muted-foreground" />
      {/* روزها */}
      <g opacity="0.3">
        <rect x="58" y="74" width="14" height="12" rx="3" fill="currentColor" />
        <rect x="80" y="74" width="14" height="12" rx="3" fill="currentColor" />
        <rect x="124" y="74" width="14" height="12" rx="3" fill="currentColor" />
        <rect x="58" y="96" width="14" height="12" rx="3" fill="currentColor" />
        <rect x="124" y="96" width="14" height="12" rx="3" fill="currentColor" />
        <rect x="146" y="96" width="0" height="12" rx="3" fill="currentColor" />
      </g>
      {/* روز نشان‌شده */}
      <g className="text-primary">
        <rect x="100" y="70" width="20" height="20" rx="6" fill="currentColor" />
        <rect x="100" y="92" width="20" height="20" rx="6" fill="currentColor" opacity="0.35" />
      </g>
    </Art>
  );
}

/* ── جلسات دادگاه ──────────────────────────────────────────────────────────── */
function SessionsArt() {
  return (
    <Art>
      <Backdrop />
      <Ground />
      {/* سکوی چکش */}
      <rect x="56" y="104" width="88" height="14" rx="6" fill="var(--muted)" stroke="currentColor" strokeWidth="2.5" />
      {/* دسته */}
      <path d="M96 84l34-34" stroke="currentColor" strokeWidth="6" opacity="0.5" />
      {/* سر چکش */}
      <g className="text-primary">
        <rect
          x="52"
          y="52"
          width="44"
          height="22"
          rx="7"
          fill="currentColor"
          transform="rotate(-45 74 63)"
        />
      </g>
      {/* موج ضربه */}
      <path d="M120 96c6-4 12-4 18 0M126 108c8-6 16-6 24 0" stroke="currentColor" strokeWidth="2.5" opacity="0.35" />
      <circle cx="152" cy="46" r="4" fill="currentColor" opacity="0.3" />
      <circle cx="166" cy="62" r="2.5" fill="currentColor" opacity="0.25" />
    </Art>
  );
}

/* ── مدارک ─────────────────────────────────────────────────────────────────── */
function DocumentsArt() {
  return (
    <Art>
      <Backdrop />
      <Ground />
      <rect
        x="52"
        y="30"
        width="80"
        height="94"
        rx="9"
        fill="var(--muted)"
        stroke="currentColor"
        strokeWidth="2.5"
        transform="rotate(-8 92 77)"
      />
      <rect
        x="64"
        y="30"
        width="80"
        height="94"
        rx="9"
        fill="var(--background)"
        stroke="currentColor"
        strokeWidth="2.5"
      />
      <path d="M80 54h48M80 70h48M80 86h30" stroke="currentColor" strokeWidth="2.5" opacity="0.4" />
      <g className="text-primary">
        <circle cx="140" cy="104" r="14" fill="currentColor" />
        <path d="M134 104.5l4 4 8-8" stroke="currentColor" strokeWidth="2.5" className="text-primary-foreground" />
      </g>
    </Art>
  );
}

/* ── گفت‌وگو ───────────────────────────────────────────────────────────────── */
function ChatArt() {
  return (
    <Art>
      <Backdrop />
      <Ground />
      <path
        d="M36 46a10 10 0 0 1 10-10h74a10 10 0 0 1 10 10v34a10 10 0 0 1-10 10H70l-20 16V90h-4a10 10 0 0 1-10-10z"
        fill="var(--background)"
        stroke="currentColor"
        strokeWidth="2.5"
      />
      <path d="M56 58h54M56 72h34" stroke="currentColor" strokeWidth="2.5" opacity="0.4" />
      <g className="text-primary">
        <path
          d="M108 76a10 10 0 0 1 10-10h36a10 10 0 0 1 10 10v22a10 10 0 0 1-10 10h-2v12l-15-12h-19a10 10 0 0 1-10-10z"
          fill="currentColor"
        />
        <path d="M124 86h24M124 96h16" stroke="currentColor" strokeWidth="2.5" className="text-primary-foreground" opacity="0.75" />
      </g>
    </Art>
  );
}

/* ── نمودار / تحلیل ────────────────────────────────────────────────────────── */
function ChartArt() {
  return (
    <Art>
      <Backdrop />
      <Ground />
      <circle cx="100" cy="72" r="42" fill="var(--background)" stroke="currentColor" strokeWidth="2.5" />
      <g className="text-primary">
        <path d="M100 72V30a42 42 0 0 1 36.4 63z" fill="currentColor" />
      </g>
      <path d="M100 72l-36.4 21A42 42 0 0 1 100 30" stroke="currentColor" strokeWidth="2.5" opacity="0.35" />
      <circle cx="100" cy="72" r="12" fill="var(--background)" stroke="currentColor" strokeWidth="2.5" />
      <path d="M150 112h20M150 122h12" stroke="currentColor" strokeWidth="2.5" opacity="0.3" />
      <path d="M30 112h20M30 122h12" stroke="currentColor" strokeWidth="2.5" opacity="0.3" />
    </Art>
  );
}

/* ── جست‌وجوی بی‌نتیجه ─────────────────────────────────────────────────────── */
function SearchArt() {
  return (
    <Art>
      <Backdrop />
      <Ground />
      <rect
        x="44"
        y="34"
        width="86"
        height="82"
        rx="9"
        fill="var(--background)"
        stroke="currentColor"
        strokeWidth="2.5"
      />
      <path d="M60 54h46M60 68h54M60 82h32" stroke="currentColor" strokeWidth="2.5" opacity="0.3" />
      <g className="text-primary">
        <circle cx="124" cy="82" r="26" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth="3.5" />
        <path d="M143 101l17 17" stroke="currentColor" strokeWidth="5" />
      </g>
      <path d="M116 74l16 16M132 74l-16 16" stroke="currentColor" strokeWidth="2.5" opacity="0.45" />
    </Art>
  );
}

/* ── صندوق خالی ────────────────────────────────────────────────────────────── */
function InboxArt() {
  return (
    <Art>
      <Backdrop />
      <Ground />
      <path
        d="M36 78l16-34a8 8 0 0 1 7-4h82a8 8 0 0 1 7 4l16 34v32a8 8 0 0 1-8 8H44a8 8 0 0 1-8-8z"
        fill="var(--background)"
        stroke="currentColor"
        strokeWidth="2.5"
      />
      <path d="M36 78h34l6 14h48l6-14h34" stroke="currentColor" strokeWidth="2.5" />
      <g className="text-primary" opacity="0.9">
        <path d="M100 26v22M84 34l16-14 16 14" stroke="currentColor" strokeWidth="3" />
      </g>
    </Art>
  );
}

/* ── به‌زودی ───────────────────────────────────────────────────────────────── */
function ComingSoonArt() {
  return (
    <Art>
      <Backdrop />
      <Ground rx={40} />
      {/* نقشه‌ی طراحی */}
      <rect
        x="48"
        y="46"
        width="104"
        height="74"
        rx="9"
        fill="var(--background)"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeDasharray="7 6"
      />
      <path d="M66 96h30v18H66zM104 82h32v32h-32z" stroke="currentColor" strokeWidth="2.5" opacity="0.4" />
      <path d="M66 74h22M66 84h14" stroke="currentColor" strokeWidth="2.5" opacity="0.3" />
      {/*
        موشک — عمداً «ایستاده» رسم شده و بعد با rotate(45) رو به بالا-راست چرخانده
        می‌شود. رسم مستقیمِ اریب یک لکه‌ی بی‌شکل می‌داد؛ این‌طور بدنه/باله/دریچه هر
        کدام مختصات خوانا دارند و شکل واقعاً «موشک» خوانده می‌شود.
      */}
      <g transform="rotate(45 146 44)">
        {/* شعله — پشت بدنه تا از زیرش بیرون بزند */}
        <path
          d="M140 56c2 9 6 14 6 14s4-5 6-14z"
          fill="currentColor"
          className="text-[var(--color-warning-accent,var(--color-yellow-500))]"
        />
        <g className="text-primary">
          {/* باله‌ها */}
          <path d="M133 42l-10 14 10-3zM159 42l10 14-10-3z" fill="currentColor" opacity="0.75" />
          {/* بدنه: نوک تیز بالا، ته صاف */}
          <path d="M146 20c8 9 13 21 13 32v4h-26v-4c0-11 5-23 13-32z" fill="currentColor" />
          {/* دریچه */}
          <circle cx="146" cy="40" r="5.5" fill="currentColor" className="text-primary-foreground" />
        </g>
      </g>
      {/* رد حرکت — خلاف جهت پرواز */}
      <path d="M118 64l-10 10M124 72l-8 8" stroke="currentColor" strokeWidth="2.5" opacity="0.4" />
      <circle cx="40" cy="36" r="3" fill="currentColor" opacity="0.3" />
      <circle cx="168" cy="94" r="4" fill="currentColor" opacity="0.25" />
    </Art>
  );
}

/**
 * رجیستری طرح‌ها.
 * ⚠️ عمداً یک `Record` صادرشده است و نه یک تابع `getIllustration(name)` — قاعده‌ی
 * `react-hooks/static-components` هر `CallExpression` که نتیجه‌اش به‌عنوان تگ JSX
 * رندر شود را «ساخت کامپوننت حین رندر» می‌شناسد، حتی وقتی تابع صرفاً یک entry ثابت
 * برمی‌گرداند. ایندکس مستقیم روی این آبجکت آن هشدار کاذب را ندارد.
 * رجوع به کامیت da0463f0 و `app/vakil/[slug]/templates/index.ts`.
 */
/* ── نداشتن دسترسی ─────────────────────────────────────────────────────────── */
function LockArt() {
  return (
    <Art>
      <Backdrop />
      <Ground />
      {/* کمان قفل — پشت بدنه کشیده می‌شود تا بدنه رویش بنشیند */}
      <path d="M78 66V52a22 22 0 0144 0v14" stroke="currentColor" strokeWidth="5" opacity="0.55" />
      <rect
        x="62"
        y="64"
        width="76"
        height="56"
        rx="11"
        fill="var(--background)"
        stroke="currentColor"
        strokeWidth="2.5"
      />
      <g className="text-primary">
        <rect x="62" y="64" width="76" height="56" rx="11" fill="currentColor" fillOpacity="0.1" />
        <circle cx="100" cy="86" r="8" fill="currentColor" fillOpacity="0.3" stroke="currentColor" strokeWidth="2.5" />
        <path d="M100 94v12" stroke="currentColor" strokeWidth="4" />
      </g>
    </Art>
  );
}

/* ── خطای سرور ─────────────────────────────────────────────────────────────── */
function ServerErrorArt() {
  return (
    <Art>
      <Backdrop />
      <Ground />
      {/* دو رَک سرور روی هم، یکی با چراغ هشدار */}
      <rect
        x="52"
        y="40"
        width="96"
        height="32"
        rx="7"
        fill="var(--background)"
        stroke="currentColor"
        strokeWidth="2.5"
      />
      <path d="M66 56h30" stroke="currentColor" strokeWidth="2.5" opacity="0.35" />
      <circle cx="132" cy="56" r="4" fill="currentColor" className="text-foreground/25" />
      <rect
        x="52"
        y="80"
        width="96"
        height="32"
        rx="7"
        fill="var(--background)"
        stroke="currentColor"
        strokeWidth="2.5"
      />
      <path d="M66 96h30" stroke="currentColor" strokeWidth="2.5" opacity="0.35" />
      <g className="text-destructive">
        <circle cx="132" cy="96" r="4" fill="currentColor" />
        {/* علامت هشدار — همان چیزی که رَک پایینی را از بالایی متمایز می‌کند */}
        <path d="M100 118l-16 26h32z" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth="2.5" />
        <path d="M100 128v6" stroke="currentColor" strokeWidth="2.5" />
        <circle cx="100" cy="139" r="1.6" fill="currentColor" />
      </g>
    </Art>
  );
}

export const ILLUSTRATIONS: Record<IllustrationName, () => React.ReactElement> = {
  cases: CasesArt,
  clients: ClientsArt,
  finance: FinanceArt,
  checklist: ChecklistArt,
  staff: StaffArt,
  calendar: CalendarArt,
  sessions: SessionsArt,
  documents: DocumentsArt,
  chat: ChatArt,
  chart: ChartArt,
  search: SearchArt,
  inbox: InboxArt,
  lock: LockArt,
  serverError: ServerErrorArt,
  comingSoon: ComingSoonArt,
};

export function isIllustrationName(value: unknown): value is IllustrationName {
  return typeof value === 'string' && value in ILLUSTRATIONS;
}

export interface IllustrationProps {
  name: IllustrationName;
  className?: string;
}

/** طرح درون‌خطی — رنگش را از `text-*` والد می‌گیرد و در هر دو تم درست است */
export function Illustration({ name, className }: IllustrationProps) {
  const Art_ = ILLUSTRATIONS[name] ?? ILLUSTRATIONS.inbox;
  return (
    <span className={cn('inline-flex select-none', className)}>
      <Art_ />
    </span>
  );
}
