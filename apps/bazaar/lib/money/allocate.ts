// فاز ۱۷ (سند بند ۶-۳): گرد کردنِ مانده‌دار.
//
// سه جای این فاز تقسیم دارند و هر سه در تومان `Int` باقی‌مانده می‌گذارند: نصف‌کردن مبلغ
// فرد بین دو شریک، سرشکن هزینه به نسبت `netAmount`، و (در گام ۵) تقسیم سود. اگر هر کدام
// ساده گرد شوند، جمع سهم‌ها با مبلغ اصلی نمی‌خواند — یعنی «۱ تومان گم شد» روی صفحه، که
// کاربر را نسبت به کل عدد بی‌اعتماد می‌کند.
//
// قاعدهٔ ثابت سند: **باقی‌مانده به بزرگ‌ترین سهم** تا Σ دقیقاً برابر مبلغ اصلی شود.

/**
 * تقسیم `total` بین سهم‌ها به نسبت `weights`.
 *
 * تضمین: `sum(result) === total` **همیشه**، حتی وقتی مجموع وزن‌ها بر مبلغ بخش‌پذیر نیست.
 *
 * باقی‌مانده یکجا به بزرگ‌ترین وزن داده می‌شود (در تساوی: اولین اندیس با آن وزن). به همین
 * دلیل ترتیب ورودی باید در صدازننده **قطعی** باشد (مثلاً مرتب‌شده بر اساس createdAt/id)،
 * وگرنه دو اجرای یکسان می‌توانند نتیجهٔ متفاوت بدهند.
 *
 * علامت: `total` می‌تواند منفی باشد (مثلاً CREDIT_CLOSE). محاسبه روی قدرمطلق انجام و
 * علامت در انتها برگردانده می‌شود، تا رفتار گرد کردن برای مثبت و منفی متقارن بماند.
 * وزن‌ها باید ناـمنفی باشند.
 */
export function splitProportional(total: number, weights: number[]): number[] {
  if (weights.length === 0) return []
  if (weights.some((w) => w < 0)) throw new Error('splitProportional: وزن منفی مجاز نیست')

  const sign = total < 0 ? -1 : 1
  const abs = Math.abs(total)
  const sumW = weights.reduce((a, b) => a + b, 0)

  // بدون وزن (همه صفر) یا بدون مبلغ: چیزی برای تقسیم نیست. صفر برمی‌گردانیم نه تقسیم
  // مساوی — «سرشکن روی اقلامی که همه netAmount صفر دارند» یک خطای داده است، نه یک حالت
  // عادی که باید بی‌صدا سرهم شود؛ صدازننده خودش باید جلویش را بگیرد.
  if (sumW === 0 || abs === 0) return weights.map(() => 0)

  const shares = weights.map((w) => Math.floor((abs * w) / sumW))
  let remainder = abs - shares.reduce((a, b) => a + b, 0)

  if (remainder > 0) {
    let maxIdx = 0
    for (let i = 1; i < weights.length; i++) {
      if (weights[i]! > weights[maxIdx]!) maxIdx = i
    }
    shares[maxIdx] = shares[maxIdx]! + remainder
    remainder = 0
  }

  return shares.map((s) => s * sign)
}

/**
 * `landedUnitCost` — بهای تمام‌شدهٔ هر واحد یک قلم خرید (سند بند ۴-۱).
 *
 * ⚠️ این تقسیم بر خلاف `splitProportional` مانده‌دار **نیست و نمی‌تواند باشد**: خروجی یک
 * عدد واحد است، جایی برای گذاشتن باقی‌مانده وجود ندارد. گرد کردن به نزدیک‌ترین تومان
 * (نه رو به پایین) انجام می‌شود تا خطا در بدترین حالت نصف شود. عدد ممیزی‌پذیرِ دقیق
 * همان `netAmount + allocatedExpense` است که جدا ذخیره می‌شود.
 */
export function landedUnitCost(netAmount: number, allocatedExpense: number, qty: number): number {
  if (qty <= 0) return 0
  return Math.round((netAmount + allocatedExpense) / qty)
}
