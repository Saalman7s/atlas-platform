export const ITEKAF_HARAKAT_FEE_RIAL = 10_000_000
export const ITEKAF_DEFAULT_FEE_RIAL = 15_000_000
export const ITEKAF_HARAKAT_CLUB = 'harakat'

/** اعضای باشگاه حرکت یک میلیون تومان و بقیه یک میلیون و پانصد هزار تومان می‌پردازند. */
export function itekafFeeRial(clubs: readonly string[] | null | undefined): number {
  return clubs?.includes(ITEKAF_HARAKAT_CLUB) ? ITEKAF_HARAKAT_FEE_RIAL : ITEKAF_DEFAULT_FEE_RIAL
}

export function itekafFeeToman(clubs: readonly string[] | null | undefined): number {
  return Math.round(itekafFeeRial(clubs) / 10)
}

export function formatToman(amount: number): string {
  return `${amount.toLocaleString('fa-IR')} تومان`
}
