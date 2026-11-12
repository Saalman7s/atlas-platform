// کارت‌های صفحه‌ی امنیت که هنوز داده‌ی واقعی ندارند: نشست‌های ورود،
// دستگاه‌های مورد اعتماد، تنظیمات سریع و تنظیمات عمومی.
//
// Source: `~/projects/shaback/frontend/app/(protected)/account/security/overview/
// components/{login-sessions,trusted-devices,quick-settings,general-settings}.tsx`
// upstream: vendor/metronic/metronic-tailwind-html-demos/dist/html/demo1/account/security/overview.html
//
// همان چیدمان و همان ستون‌های شبک، ولی **بی داده‌ی جعلی**: جدول‌ها خالی‌اند و
// سوئیچ‌ها غیرفعال، با نشان «به‌زودی» روی سرِ کارت. شبک خودش هم روی
// `general-settings` و ردیف «اجبار ۲FA» روکش «coming soon» گذاشته بود؛
// این‌جا همان کار با `ComingSoonBadge` ی `@atlas/ui` انجام می‌شود، نه با
// روکش دست‌ساز blur.
//
// TODO(smart-org account): این‌ها به مدل‌هایی نیاز دارند که در
// `packages/core/database/prisma/smart-org/schema.prisma` نیستند و کارت
// اجازه‌ی migration نداده:
//   - نشست‌ها و دستگاه‌ها: مدل `UserSession` (jti، userAgent، ip، lastSeenAt،
//     expiresAt) — NextAuth ی این اپ نشست را JWT نگه می‌دارد، جدول ندارد.
//   - لاگ امنیت: مدل `SecurityAuditLog` (eventType، severity، ip، device).
//   - تنظیمات سریع/عمومی: مدل ترجیح کاربر (اجبار دو‌عاملی، اجازه‌ی موقعیت…).
// تا آن migration، هر چهار کارت «به‌زودی» می‌مانند.
//
// drift از شبک: `HexagonBadge` ی partials ی شبک نیامد (در `@atlas/ui` نیست و
// مال مترونیک است) ⇒ همان دایره‌ی آیکونِ درون‌مخزنی. `DropdownMenu5/6` ی شبک
// هم نیامد: منوی سه‌نقطه روی ردیفی که داده ندارد بی‌معناست.
import type { ReactNode } from 'react'
import {
  Badge,
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
  ComingSoonBadge,
  KeenIcon,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@atlas/ui'

/**
 * جدول خالی با همان ستون‌های شبک — به‌جای ردیف‌های ساختگی، یک پیام.
 * صفحه‌های `log/` و `devices/` هم همین را می‌گیرند تا ستون‌ها یک‌جا تعریف شوند.
 */
export function SecurityEmptyTable({ columns, message }: { columns: string[]; message: string }) {
  return (
    <Table className="align-middle text-sm text-secondary-foreground">
      <TableHeader>
        <TableRow className="bg-accent/60">
          {columns.map((column, index) => (
            <TableHead key={column} className={`h-10 min-w-20 ${index === 0 ? 'text-start min-w-48' : 'text-end'}`}>
              {column}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow>
          <TableCell colSpan={columns.length} className="py-8 text-center text-secondary-foreground">
            {message}
          </TableCell>
        </TableRow>
      </TableBody>
    </Table>
  )
}

/** ردیف «آیکون + عنوان + توضیح + کنش» ی شبک، با کنشِ غیرفعال. */
function SettingRow({
  icon,
  title,
  description,
  action,
}: {
  icon: string
  title: string
  description: string
  action: ReactNode
}) {
  return (
    <CardContent className="flex flex-wrap items-center justify-between gap-2.5 border-b border-border px-5 py-4 sm:flex-nowrap">
      <div className="flex items-start gap-3.5">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-full border border-input bg-muted/30">
          <KeenIcon icon={icon} className="text-base text-muted-foreground" />
        </div>
        <div className="flex flex-col gap-0.5">
          <span className="text-sm font-medium leading-none text-mono">{title}</span>
          <span className="text-sm text-secondary-foreground">{description}</span>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2.5">{action}</div>
    </CardContent>
  )
}

export function LoginSessionsCard() {
  return (
    <Card className="min-w-full">
      <CardHeader>
        <CardTitle>نشست‌های ورود</CardTitle>
        <ComingSoonBadge />
      </CardHeader>
      <CardContent className="p-0">
        <SecurityEmptyTable
          columns={['دستگاه', 'موقعیت', 'آخرین فعالیت']}
          message="تاریخچه‌ی ورود هنوز نگه داشته نمی‌شود."
        />
      </CardContent>
      <CardFooter className="justify-center text-xs text-secondary-foreground">
        با آمدن جدول نشست‌ها، هر ورود با دستگاه و زمانش این‌جا دیده می‌شود.
      </CardFooter>
    </Card>
  )
}

export function TrustedDevicesCard() {
  return (
    <Card className="min-w-full">
      <CardHeader>
        <CardTitle>دستگاه‌های مورد اعتماد</CardTitle>
        <ComingSoonBadge />
      </CardHeader>
      <CardContent className="p-0">
        <SecurityEmptyTable
          columns={['دستگاه', 'آخرین نشست', 'وضعیت']}
          message="هیچ دستگاهی ثبت نشده است."
        />
      </CardContent>
    </Card>
  )
}

export function QuickSettingsCard() {
  return (
    <Card className="min-w-full">
      <CardHeader>
        <CardTitle>تنظیمات سریع</CardTitle>
        <ComingSoonBadge />
      </CardHeader>
      <SettingRow
        icon="shield-tick"
        title="اجبار ورود دو مرحله‌ای"
        description="ورود همیشه کد یک‌بارمصرف بخواهد، حتی روی دستگاه شناخته‌شده."
        action={<Switch size="sm" disabled />}
      />
      <SettingRow
        icon="exit-right"
        title="خروج از همه‌ی دستگاه‌ها"
        description="بستن همه‌ی نشست‌های باز جز نشست همین مرورگر."
        action={
          <Badge size="sm" variant="outline">
            نیازمند جدول نشست‌ها
          </Badge>
        }
      />
    </Card>
  )
}

export function GeneralSettingsCard() {
  return (
    <Card className="min-w-full">
      <CardHeader>
        <CardTitle>تنظیمات عمومی</CardTitle>
        <ComingSoonBadge />
      </CardHeader>
      <SettingRow
        icon="users"
        title="جلوگیری از دعوت همکار تازه"
        description="فقط مدیر محیط کاری بتواند عضو تازه اضافه کند."
        action={<Switch size="sm" disabled />}
      />
      <SettingRow
        icon="geolocation"
        title="اجازه‌ی دسترسی به موقعیت"
        description="ثبت موقعیت تقریبی هنگام ورود، برای تشخیص ورود مشکوک."
        action={<Switch size="sm" disabled />}
      />
      <SettingRow
        icon="notification-status"
        title="هشدار ورود تازه"
        description="اعلان، هر بار که از دستگاهی تازه وارد شوید."
        action={<Switch size="sm" disabled />}
      />
    </Card>
  )
}
