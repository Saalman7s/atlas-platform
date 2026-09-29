// هم‌گام‌سازی کوکی httpOnly با access_token در localStorage — فقط برای proxy.ts (چک is_active)
export async function setSessionCookie(token: string): Promise<void> {
  try {
    await fetch('/api/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token }),
    });
  } catch {
    // اگر ست‌کردن کوکی شکست بخورد، ورود کاربر همچنان با localStorage کار می‌کند
  }
}

export async function clearSessionCookie(): Promise<void> {
  try {
    await fetch('/api/session', { method: 'DELETE' });
  } catch {
    // بی‌اهمیت — کوکی با expire شدن طبیعی هم پاک می‌شود
  }
}
