// فاز ۲۷ کارت ۳۰ — یک منبع برای هش/مقایسهٔ «کد عبور مدیریت»، تا کارت ۳۱ (بررسی PIN سر
// صندوق) و پروفایل (تعیین/تغییر) cost را در دو جا واگرا نکنند. همان cost ۱۰ که
// app/api/profile/password/route.ts برای رمز حساب استفاده می‌کند (کپی‌شده، نه بازابداع).
export async function hashPin(pin: string): Promise<string> {
  const bcrypt = await import('bcryptjs')
  return bcrypt.hash(pin, 10)
}

export async function comparePin(pin: string, hash: string): Promise<boolean> {
  const bcrypt = await import('bcryptjs')
  return bcrypt.compare(pin, hash)
}
