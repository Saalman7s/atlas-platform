// فاز ۲۴ گام ۳ / کارت ۲۵ — قالب‌بندی و برچسب مبالغ (ریال).

/**
 * رشتهٔ BigInt (از API) را با اعداد فارسی و جداکنندهٔ هزارتایی نمایش می‌دهد.
 * هرگز Number() نمی‌شود — از BigInt مستقیماً toLocaleString.
 */
export function formatRial(amount: string): string {
  try {
    return BigInt(amount).toLocaleString('fa-IR')
  } catch {
    return amount
  }
}

export const RIAL_UNIT_LABEL = 'ریال'
