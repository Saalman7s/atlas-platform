// فاز ۲۴ گام ۲ / کارت ۱۸ — نمایش تفصیلی‌های ردیف سند، با پشتیبانی از ت۱۴-ب.
//
// 🔴 اصل «منطق ثابت، نمایش منعطف» (§۴-۲): این کامپوننت هیچ داده‌ای را ذخیره نمی‌کند
// یا ارسال نمی‌کند. `showCostCenterAsSubsidiary` فقط لایهٔ نمایش را کنترل می‌کند:
//   — false (پیش‌فرض): مرکز هزینه در ستون مستقل خودش نشان داده می‌شود (بیرون از این
//     کامپوننت، در صفحهٔ فراخواننده).
//   — true: یک ردیف مجازی «مرکز هزینه» به لیست تفصیلی‌ها اضافه می‌شود — ردیفی که
//     هرگز در `JournalLineSubsidiary` وجود نداشته و نخواهد داشت.
//
// ⚠️ هیچ `SubsidiaryType` با کلید `COST_CENTER` ساخته نمی‌شود — هرگز، در هیچ حالت پرچم.
'use client'

import { Badge } from '@atlas/ui'
import type { JournalLineCostCenter, JournalLineSubsidiary } from '../types'

interface SubsidiaryDisplayProps {
  /** تفصیلی‌های واقعی از `JournalLineSubsidiary` — هرگز دستکاری نمی‌شوند */
  subsidiaries: JournalLineSubsidiary[]
  /** مرکز هزینهٔ ردیف از `JournalLine.costCenter` — null یعنی ندارد */
  costCenter: JournalLineCostCenter | null
  /**
   * ت۱۴-ب: وقتی `true`، مرکز هزینه به‌صورت یک ردیف **مجازی** در کنار تفصیلی‌ها نشان
   * داده می‌شود. وقتی `false`، این کامپوننت فقط تفصیلی‌های واقعی را می‌نمایاند.
   */
  showCostCenterAsSubsidiary: boolean
}

/**
 * لیست تفصیلی‌های یک ردیف سند را نمایش می‌دهد.
 *
 * وقتی `showCostCenterAsSubsidiary = true` و مرکز هزینه موجود باشد، یک ردیف مجازی با
 * برچسب «مرکز هزینه» در ابتدای لیست درج می‌شود. این ردیف **در دیتابیس وجود ندارد** —
 * فقط در لایهٔ نمایش زنده می‌شود.
 *
 * وقتی هیچ تفصیلی‌ای (واقعی یا مجازی) وجود نداشته باشد، `null` برمی‌گرداند.
 */
export function SubsidiaryDisplay({
  subsidiaries,
  costCenter,
  showCostCenterAsSubsidiary,
}: SubsidiaryDisplayProps) {
  const hasRealSubsidiaries = subsidiaries.length > 0
  const showVirtualCostCenter = showCostCenterAsSubsidiary && costCenter !== null

  if (!hasRealSubsidiaries && !showVirtualCostCenter) return null

  return (
    <div className="flex flex-wrap gap-1">
      {/* ردیف مجازی مرکز هزینه — فقط وقتی پرچم روشن است و مرکز هزینه دارد */}
      {showVirtualCostCenter && costCenter && (
        <span className="inline-flex items-center gap-1 text-xs">
          <span className="text-muted-foreground">مرکز هزینه:</span>
          <Badge variant="outline" className="text-xs font-normal">
            {costCenter.code} — {costCenter.name}
          </Badge>
        </span>
      )}

      {/* تفصیلی‌های واقعی از JournalLineSubsidiary — دست‌نخورده */}
      {subsidiaries.map((sub) => (
        <span
          key={`${sub.subsidiaryType.id}-${sub.subsidiaryAccount.id}`}
          className="inline-flex items-center gap-1 text-xs"
        >
          <span className="text-muted-foreground">{sub.subsidiaryType.name}:</span>
          <Badge variant="outline" className="text-xs font-normal">
            {sub.subsidiaryAccount.code} — {sub.subsidiaryAccount.name}
          </Badge>
        </span>
      ))}
    </div>
  )
}
