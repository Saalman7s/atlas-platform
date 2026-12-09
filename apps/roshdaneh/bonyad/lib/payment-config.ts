export function isZibalConfigured() {
  return Boolean(process.env.ZIBAL_MERCHANT_ID || process.env.ETEBAR_ZIBAL_MERCHANT)
}
