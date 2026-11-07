// فاز ۱۷ گام ۵ — بلوک مشترک «سود دوره» (docs/bazaar/features/purchasing-costing-and-investors.md
// §۴-۳ «دو عدد سود»، §۸-۴ کپشن استهلاک). ق۱۰ پک: این کامپوننت تنها جایی است که کپشن
// «استهلاک لحاظ نشده» رندر می‌شود — کارت‌های ۱۰ و ۱۲ به‌جای چیدمان خودشان همین را
// رندر می‌کنند، پس هیچ صفحه‌ای نمی‌تواند این کپشن را از قلم بیندازد.
//
// فاز ۲۱ کارت ۱۳ (docs/bazaar/features/fixed-assets.md §۵-۴، PACK ق۹): حالا که ماژول
// دارایی ثابت ساخته شده، کپشن بی‌قیدوشرط به سه حالتِ `coverage` تبدیل شده —
// COVERED/NO_ASSET_REGISTER/PARTIAL. 🔴 `coverage` prop اجباری است و `default` ندارد؛
// هر صدازنندهٔ این کامپوننت باید صریح دربارهٔ وضعیت استهلاک تصمیم بگیرد (تا tsc صفحه‌ای
// که فراموش کرده را پیدا کند). و اگر در زمان اجرا بازهم `undefined` برسد (دادهٔ کهنهٔ
// کش‌شده، مثلاً)، فال‌بک ساختاری همان کپشن فاز ۱۷ است، نه سکوت — این گیت باید ساختاری
// بماند، شرطی‌شدنش دقیقاً همان محافظی است که ق۱۰ فاز ۱۷ گذاشته بود.
//
// فاز ۲۱ کارت ۲۴ (ق۹ پک، س۳ — ۰۴ ۱۴۰۵/۰۷/۲۸): برای PARTIAL متن فاز ۱۷ («ماژول دارایی
// ثابت … هنوز ساخته نشده») دیگر درست نیست — ماژول از کارت ۰۱ ساخته شده، فقط استهلاک
// بعضی ماه‌های *این* دوره هنوز اجرا نشده. `PartialDepreciationCaveat` زیر متن
// مخصوص همین حالت را می‌دهد؛ `Phase17DepreciationCaveat` دست‌نخورده می‌ماند و فقط
// برای فال‌بک `coverage === undefined` صدا زده می‌شود — رشتهٔ «استهلاک لحاظ نشده»
// همچنان در این فایل است (پذیرش ق۹).
//
// Source برای الگوی Card/Table: apps/bazaar/app/(protected)/reports/components/payment-breakdown-table.tsx
// Source برای الگوی Alert هشدار: apps/bazaar/app/(protected)/shifts/components/stale-shift-notice.tsx
'use client'

import {
  Alert,
  AlertDescription,
  AlertIcon,
  AlertTitle,
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardHeading,
  KeenIcon,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@atlas/ui'
import { toJalaliDateTime } from '@atlas/persian-date'
import { useMoney } from '@/hooks/use-money'
import { formatPeriodLabel } from '@/app/(protected)/periods/types'
import type { DepreciationCoverage, PeriodPLReportData } from '@/app/(protected)/periods/types'

const JALALI_MONTH_NAMES = [
  'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
  'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند',
] as const

function periodTitle(data: PeriodPLReportData): string {
  if (data.quarter !== null) return formatPeriodLabel(data.jalaliYear, data.quarter)
  if (data.month !== null) {
    const name = JALALI_MONTH_NAMES[data.month - 1] ?? ''
    return `${data.jalaliYear.toLocaleString('fa-IR')} — ${name}`
  }
  return data.jalaliYear.toLocaleString('fa-IR')
}

interface PLLine {
  label: string
  value: number
  /** جمع‌بندی‌ها (سود ناخالص/سود عملیاتی/سود خالص) پررنگ‌تر رندر می‌شوند. */
  emphasis?: boolean
  /** فاز ۲۱ کارت ۲۲ (ق۱۰) — ردیف‌های زیرِ تیتر «درآمدها و هزینه‌های غیرعملیاتی»
   *  تورفتگی می‌گیرند (ps اضافه)؛ ردیف‌های قبلی این فلگ را ندارند و مارک‌آپشان
   *  دست‌نخورده می‌ماند. */
  indent?: boolean
  /** فاز ۲۱ کارت ۲۲ — تیتر بخش: فقط برچسب رندر می‌شود (ستون مبلغ خالی است،
   *  `value` این ردیف خوانده نمی‌شود). */
  heading?: boolean
}

/**
 * فاز ۲۱ کارت ۱۳ — ورودی قید استهلاک. صداکننده آن را از همان `data`ی گزارش دوره
 * می‌سازد (`depreciationExpense`/`depreciationCoverage`، کارت ۰۹) به‌علاوهٔ پیام آمادهٔ
 * preflight وقتی در دسترس است. `missingMonthsMessage` فقط برای PARTIAL خوانده می‌شود؛
 * صفحاتی که preflight ندارند (مثل گزارش عمومی دوره، بدون شناسهٔ دوره) آن را نمی‌فرستند
 * و تنها متن ثابت فاز ۱۷ نمایش داده می‌شود — خالی‌بودنش حذف قید نیست.
 *
 * فاز ۲۱ کارت ۳۳ (ق۱۲ بند ۵) — `approval` فقط برای COVERED معنا دارد:
 * - null یا undefined: قید «در انتظار تأیید مدیر»
 * - مقداردار: بدون قید، سطر «تأیید استهلاک: نام · تاریخ جلالی»
 */
export interface PeriodDepreciationCoverage {
  status: DepreciationCoverage
  depreciationExpense: number
  /** عیناً `message` یافتهٔ preflight با کد DEPRECIATION_MONTHS_MISSING — نساخته‌شده
   *  دوباره، فقط پاس‌داده‌شده، تا متن ماه‌های جامانده هیچ‌وقت از این‌جا واگرا نشود. */
  missingMonthsMessage?: string
  /** فاز ۲۱ کارت ۳۳ (ق۱۲ بند ۵) — تأیید مدیر بر پوشش استهلاک این دوره.
   *  undefined/null ⟹ «در انتظار تأیید». مقداردار ⟹ سطر اطلاعاتی با نام و تاریخ. */
  approval?: { approvedAt: string; approvedByName: string | null } | null
  /** فاز ۲۱ کارت ۴۳ (OQ-6 = ب) — `true` یعنی دارایی هست ولی هیچ ماهِ این دوره انتظار
   *  استهلاک نمی‌رفت (کارت ۳۶). اختیاری/بدون default: هر دو صداکننده در `paths:` این
   *  کارت آپدیت شده‌اند، پس undefined فقط برای صداکنندهٔ ناشناختهٔ آینده پیش می‌آید —
   *  آن‌وقت هم چیزی رندر نمی‌شود (قید اضافه، نه فال‌بک ساختاری ق۹؛ زنجیرهٔ اصلی دست‌نخورده است). */
  noneSubject?: boolean
  /** فاز ۲۱ کارت ۴۳ — تعداد دارایی ثبت‌شده، برای متن قید («…از N دارایی ثبت‌شده…»). */
  assetCount?: number
}

export interface PeriodPlBreakdownProps {
  data: PeriodPLReportData
  /** 🔴 اجباری، بدون default — ق۹ پک فاز ۲۱: شرطی‌شدن کپشن استهلاک باید روی خودِ
   *  prop باشد نه مقدار پیش‌فرضش، وگرنه tsc صدازنندهٔ فراموش‌کرده را گم می‌کند. */
  coverage: PeriodDepreciationCoverage
}

/** قید فاز ۱۷ — عیناً، کلمه‌به‌کلمه (جملهٔ تأییدشدهٔ سعید، purchasing-costing-and-investors.md
 *  §۸-۴). فقط فال‌بک `coverage === undefined` در زمان اجرا — ق۹ پک: رشتهٔ «استهلاک
 *  لحاظ نشده» باید همیشه در این فایل بماند، حتی بعد از فاز ۲۱. 🔴 دیگر برای PARTIAL
 *  صدا زده نمی‌شود (کارت ۲۴) — آن متن می‌گفت ماژول «هنوز ساخته نشده» که از کارت ۰۱
 *  به بعد دیگر درست نیست. */
function Phase17DepreciationCaveat() {
  return (
    <Alert variant="warning" appearance="light">
      <AlertIcon><KeenIcon icon="information-2" /></AlertIcon>
      <AlertTitle>استهلاک لحاظ نشده</AlertTitle>
      <AlertDescription className="flex flex-col gap-1.5">
        <span>
          این عدد شامل استهلاک دارایی‌های ثابت نیست — ماژول دارایی ثابت و استهلاک
          (فاز ۲۱) هنوز ساخته نشده. وقتی ساخته شود، سود خالص واقعی از این عدد کمتر
          خواهد بود. تا آن زمان، هیچ برآورد یا عدد دستی استهلاکی جایگزین این کپشن
          نمی‌شود — عدد گم‌شدهٔ صریح بهتر از عدد حدسی است.
        </span>
      </AlertDescription>
    </Alert>
  )
}

/**
 * فاز ۲۱ کارت ۲۴ (ق۹ پک، س۳) — متن مخصوص PARTIAL: ماژول دارایی ثابت ساخته شده
 * (برخلاف Phase17DepreciationCaveat، اینجا دیگر سخنی از «هنوز ساخته نشده» نیست)،
 * فقط استهلاک بعضی ماه‌های *همین* دوره هنوز اجرا نشده و سود خالص این دوره بیش از
 * واقع نمایش داده شده. `missingMonthsMessage` وقتی preflight در دسترس است (صفحهٔ
 * جزئیات دوره، کارت ۱۰) ماه‌ها را نام می‌برد؛ صفحاتی که preflight ندارند
 * (گزارش عمومی دوره، کارت ۱۲) فقط متن کلی را نشان می‌دهند.
 */
function PartialDepreciationCaveat({ missingMonthsMessage }: { missingMonthsMessage?: string }) {
  return (
    <Alert variant="warning" appearance="light">
      <AlertIcon><KeenIcon icon="information-2" /></AlertIcon>
      <AlertTitle>استهلاک این دوره کامل لحاظ نشده</AlertTitle>
      <AlertDescription className="flex flex-col gap-1.5">
        <span>
          استهلاک برخی ماه‌های این دوره هنوز اجرا نشده و در این عدد لحاظ نشده است —
          سود خالص نمایش‌داده‌شده بیش از واقع است. تا اجرای استهلاک این ماه‌ها، هیچ
          برآورد یا عدد دستی جایگزین این کپشن نمی‌شود.
        </span>
        {missingMonthsMessage && <span className="text-foreground">{missingMonthsMessage}</span>}
      </AlertDescription>
    </Alert>
  )
}

/**
 * فاز ۲۱ کارت ۳۳ (ق۱۲ بند ۵) — قید «در انتظار تأیید مدیر»: استهلاک ثبت شده ولی
 * هنوز مدیر تأیید نکرده. فقط برای COVERED بدون approval صدا زده می‌شود؛ سایر حالات
 * component مخصوص خودشان را دارند (Phase17DepreciationCaveat، PartialDepreciationCaveat).
 */
function CoveredPendingApprovalCaveat() {
  return (
    <Alert variant="warning" appearance="light">
      <AlertIcon><KeenIcon icon="information-2" /></AlertIcon>
      <AlertTitle>در انتظار تأیید مدیر</AlertTitle>
      <AlertDescription>
        استهلاک این دوره ثبت شده ولی هنوز به تأیید مدیر نرسیده است؛ تا تأیید، عدد سود با احتیاط خوانده شود
      </AlertDescription>
    </Alert>
  )
}

/**
 * فاز ۲۱ کارت ۴۳ (OQ-6 = ب) — قید اطلاعاتی: سازمان دارایی دارد ولی هیچ‌کدام در این
 * دوره مشمول استهلاک نبود (کارت ۳۶: نه تاریخ آمادهٔ بهره‌برداری در دوره، نه استهلاک
 * باقی‌مانده). این قید **مستقل** از زنجیرهٔ `coverage.status` زیر است و هیچ شاخه‌ای
 * از آن را عوض نمی‌کند — فقط کنارش، بالاتر، رندر می‌شود (ق۹: زنجیره ساختاری دست‌نخورده).
 * `count` همیشه عدد دفتر دارایی است (OQ-6 پاسخ ۰۴: تنها شماری که کاربر می‌بیند).
 */
function NoneSubjectCaveat({ count }: { count: number }) {
  return (
    <Alert variant="info" appearance="light">
      <AlertIcon><KeenIcon icon="information-2" /></AlertIcon>
      <AlertTitle>هیچ دارایی‌ای مشمول استهلاک نیست</AlertTitle>
      <AlertDescription>
        در این دوره هیچ‌یک از {count.toLocaleString('fa-IR')} دارایی ثبت‌شده مشمول
        استهلاک نبود — نه تاریخ آمادهٔ بهره‌برداری در این دوره داشتند و نه استهلاک
        باقی‌مانده
      </AlertDescription>
    </Alert>
  )
}

/**
 * بلوک مشترک سود دوره — کارت ۰۹ داده را می‌سازد، کارت‌های ۱۰ و ۱۲ آن را رندر می‌کنند
 * (ق۱۰). همیشه با همین یک تایپ از پاسخ GET /api/reports/period کار می‌کند.
 */
export function PeriodPlBreakdown({ data, coverage }: PeriodPlBreakdownProps) {
  const { formatMoney: fmt } = useMoney()
  // فاز ۲۱ کارت ۲۲ (ق۱۰) — همان قاعدهٔ «صفر چیزی نشان نمی‌دهد» که شمارش‌های پایین
  // کامپوننت (خطوط ۱۸۹-۲۰۳ قبلی) دارند؛ «سود عملیاتی» قاعده‌اش جداست: همیشه رندر
  // می‌شود چون همان خطی است که اتحادِ جمع را خوانا می‌کند.
  const showNonOperating = data.nonOperatingIncome > 0 || data.nonOperatingExpense > 0
  // 🔴 خواستهٔ ۰۴ (۱۴۰۵/۰۷/۲۸): netProfit علامت‌دار است و منفی‌اش «زیان خالص دوره»
  // نمایش داده می‌شود، با مقدار قدرمطلق (بی علامت منفی کنار کلمهٔ «زیان»). صفر و مثبت
  // «سود خالص دوره» می‌مانند.
  const netProfitIsLoss = data.netProfit < 0

  const lines: PLLine[] = [
    { label: 'درآمد (فروش منهای مرجوعی تأییدشده)', value: data.revenue },
    { label: 'ارزش موجودی اول دوره', value: data.openingInventoryValue },
    { label: 'تمام‌شدهٔ خریدها و تولیدهای دوره', value: data.purchasesValue },
    { label: 'ارزش موجودی پایان دوره', value: data.closingInventoryValue },
    { label: 'بهای تمام‌شدهٔ کالای فروش‌رفته (COGS)', value: data.cogs, emphasis: true },
    { label: 'سود ناخالص', value: data.grossProfit, emphasis: true },
    { label: 'هزینه‌های دورهٔ جاری', value: data.periodExpenses },
    // فاز ۱۹ کارت ۲۲e (پ۱۱، spec §۵): تفکیک نمایشی wastageExpense از داخل همان
    // periodExpenses بالا — یک کسر اضافه نیست، دقیقاً همان قاعدهٔ depreciationExpense.
    // «صفر چیزی نشان نمی‌دهد» (همان قاعدهٔ showNonOperating بالاتر در همین فایل).
    ...(data.wastageExpense > 0
      ? [{ label: 'از جمله ضایعات انبار', value: data.wastageExpense, indent: true }]
      : []),
    { label: 'سود عملیاتی', value: data.operatingProfit, emphasis: true },
    ...(showNonOperating
      ? [
          { label: 'درآمدها و هزینه‌های غیرعملیاتی', value: 0, heading: true },
          { label: 'سود واگذاری دارایی ثابت', value: data.nonOperatingIncome, indent: true },
          { label: 'زیان واگذاری دارایی ثابت', value: data.nonOperatingExpense, indent: true },
        ]
      : []),
    {
      label: netProfitIsLoss ? 'زیان خالص دوره' : 'سود خالص دوره',
      value: Math.abs(data.netProfit),
      emphasis: true,
    },
  ]

  return (
    <Card>
      <CardHeader className="flex-wrap gap-2.5">
        <CardHeading className="flex flex-col gap-1">
          <span>سود دوره — {periodTitle(data)}</span>
          <span className="text-xs font-normal text-muted-foreground">
            بر مبنای میانگین موزون دوره‌ای؛ مبنای تقسیم سود — نه «سود ناخالص لحظه‌ای»ِ
            صفحهٔ فروش که روی آخرین قیمت خرید تقریب می‌زند (سند §۴-۳)
          </span>
        </CardHeading>
        <Badge
          variant={data.computed === 'snapshot' ? 'success' : 'warning'}
          appearance="light"
        >
          {data.computed === 'snapshot' ? 'عدد قطعی دورهٔ بسته' : 'محاسبهٔ زنده — تا بستن دوره قابل تغییر است'}
        </Badge>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* فاز ۲۱ کارت ۴۳ (OQ-6 = ب) — قید اطلاعاتی مستقل، بالای زنجیرهٔ اصلی و بی‌اثر
            روی شاخه‌های آن. `noneSubject` فقط همراه `COVERED` می‌تواند true باشد
            (کارت ۳۶: نبودِ ماهِ انتظاررفته یعنی نبودِ ماهِ جامانده)، پس روی دورهٔ باز یا
            دورهٔ بسته‌ی تأییدنشده، قید «در انتظار تأیید مدیر» زیر همین قید هم می‌آید —
            عمدی است و دقیقاً موضوع OQ-7 (پاسخ ۰۴ = الف: تأیید مدیر لازم است حتی برای
            دوره‌ای که هیچ دارایی‌ای مشمول نبود). کنار هم آمدنشان را «رفع تکرار» نکن. */}
        {coverage?.noneSubject === true && (
          <NoneSubjectCaveat count={coverage.assetCount ?? 0} />
        )}

        {/* فاز ۲۱ کارت ۱۳ / ق۹ پک — گیت ساختاری: `coverage` نبودن (undefined در زمان
            اجرا) یعنی فال‌بک به قید فاز ۱۷، نه حذف قید. هر سه حالت دیگر زیر `coverage`
            واقعی تصمیم می‌گیرند، هیچ‌کدام شرط‌شان را از خودِ `data` نمی‌خوانند. */}
        {!coverage ? (
          <Phase17DepreciationCaveat />
        ) : coverage.status === 'PARTIAL' ? (
          <PartialDepreciationCaveat missingMonthsMessage={coverage.missingMonthsMessage} />
        ) : coverage.status === 'NO_ASSET_REGISTER' ? (
          <Alert variant="info" appearance="light">
            <AlertIcon><KeenIcon icon="information-2" /></AlertIcon>
            <AlertTitle>بدون دفتر دارایی ثابت</AlertTitle>
            <AlertDescription>
              این سازمان دفتر دارایی ثابت ندارد؛ استهلاکی ثبت نشده
            </AlertDescription>
          </Alert>
        ) : coverage.status === 'COVERED' && !coverage.approval ? (
          /* ق۱۲ بند ۵ — COVERED بدون تأیید: «در انتظار تأیید مدیر» */
          <CoveredPendingApprovalCaveat />
        ) : coverage.status === 'COVERED' && coverage.approval ? (
          /* ق۱۲ بند ۵ — COVERED با تأیید: سطر مشخصات تأیید */
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <KeenIcon icon="check-circle" className="size-3.5 text-success" />
            <span>
              تأیید استهلاک: {coverage.approval.approvedByName ?? '—'} · {toJalaliDateTime(coverage.approval.approvedAt)}
            </span>
          </div>
        ) : null}

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>سرفصل</TableHead>
              <TableHead className="text-end">مبلغ</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {lines.map((line) =>
              line.heading ? (
                <TableRow key={line.label}>
                  <TableCell colSpan={2} className="pt-3 text-xs font-medium text-foreground">
                    {line.label}
                  </TableCell>
                </TableRow>
              ) : (
                <TableRow key={line.label}>
                  <TableCell
                    className={
                      (line.emphasis
                        ? 'text-sm font-medium text-foreground'
                        : 'text-sm text-muted-foreground') + (line.indent ? ' ps-6' : '')
                    }
                  >
                    {line.label}
                  </TableCell>
                  <TableCell
                    className={
                      line.emphasis
                        ? 'text-end font-mono text-sm font-semibold text-foreground'
                        : 'text-end font-mono text-sm text-muted-foreground'
                    }
                  >
                    {fmt(line.value)}
                  </TableCell>
                </TableRow>
              ),
            )}
          </TableBody>
        </Table>

        {/* ق۲ بخش ۳ — فقط وقتی شمارش غیرصفر است رندر می‌شود؛ صفر چیزی نشان نمی‌دهد. */}
        {(data.uncostedProductCount > 0 || data.negativeQtyProductCount > 0) && (
          <div className="flex flex-col gap-1.5 text-xs text-muted-foreground">
            {data.uncostedProductCount > 0 && (
              <span>
                موجودی بدون بهای شناخته‌شده: {data.uncostedProductCount.toLocaleString('fa-IR')} کالا
              </span>
            )}
            {data.negativeQtyProductCount > 0 && (
              <span>
                کالا با موجودی منفی: {data.negativeQtyProductCount.toLocaleString('fa-IR')}
              </span>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
