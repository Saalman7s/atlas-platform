// New — ا۲ (`PACK.md` §۵): representative-settlement formula, one product's own business rule
// (ت۴), computed off a `SettlementRule` row (`percent` + `fixedAmount`). Rial `Int` arithmetic
// only: `Math.round` collapses the one place a `Float` percent could leak a fraction of a rial.
export interface SettlementInput {
  grossRials: number
  percent: number
  fixedAmount: number
}

export interface SettlementResult {
  gross: number
  commission: number
  net: number
}

/**
 * `commission = round(gross * percent / 100) + fixedAmount`, `net = gross - commission`.
 * Negative or non-finite input is a caller bug, not a value to clamp — this report is labeled
 * «نمونه» (ت۱۰) but it still must not show invented money.
 */
export function computeSettlement(input: SettlementInput): SettlementResult {
  const { grossRials, percent, fixedAmount } = input
  if (
    !Number.isFinite(grossRials) ||
    !Number.isFinite(percent) ||
    !Number.isFinite(fixedAmount)
  ) {
    throw new Error('INVALID_SETTLEMENT_INPUT')
  }
  if (grossRials < 0 || percent < 0 || fixedAmount < 0) {
    throw new Error('INVALID_SETTLEMENT_INPUT')
  }

  const commission = Math.round((grossRials * percent) / 100) + fixedAmount
  const net = grossRials - commission
  return { gross: grossRials, commission, net }
}
