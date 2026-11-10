// فاز ۲۷ کارت ۰۸ — شکل یک ردیف `Unit` به‌همان شکلی که `org-units.server.ts` از دیتابیس
// می‌خواند، و نقشهٔ آن برای یک درخواست (lookup هم به `id` هم به `code`؛ کالاهای تازه
// `unitId` دارند، ردیف‌های قدیمی هنوز `unitCode` را حمل می‌کنند — هر دو باید جواب بدهند).
import type { AnyDimension } from './catalog'

export interface UnitRow {
  id: string
  code: string
  name: string
  dimension: AnyDimension
  /** ضریب تبدیل به واحد پایهٔ همان بُعد — همان `Unit.factorToBase` در schema */
  factorToBase: number
  /** حداکثر رقم اعشار مجاز در ورودی نمایشی این واحد (Q26) */
  decimals: number
  isSystem: boolean
  isActive: boolean
}

export interface UnitMap {
  byId: ReadonlyMap<string, UnitRow>
  byCode: ReadonlyMap<string, UnitRow>
}

export function buildUnitMap(rows: readonly UnitRow[]): UnitMap {
  const byId = new Map<string, UnitRow>()
  const byCode = new Map<string, UnitRow>()
  for (const row of rows) {
    byId.set(row.id, row)
    byCode.set(row.code, row)
  }
  return { byId, byCode }
}

/** `unitRef` می‌تواند `unitId` (uuid، کالاهای تازه) یا `unitCode` قدیمی باشد — به هر دو نگاه می‌کند. */
export function lookupUnitRow(unitRef: string | null | undefined, map: UnitMap): UnitRow | undefined {
  if (!unitRef) return undefined
  return map.byId.get(unitRef) ?? map.byCode.get(unitRef)
}
