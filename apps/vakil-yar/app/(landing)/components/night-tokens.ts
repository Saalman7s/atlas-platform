// هیروی مشکی — ۱۴۰۵/۰۷/۲۲، تأییدشده‌ی سعید («هیرو مشکی بمانه، تأیید شد»).
// به‌جای کلاس‌های جدا، توکن‌های `--lk-*` در محدوده‌ی هیرو برعکس می‌شوند تا همان
// کلاس‌ها روی مشکی درست دربیایند. برگشت به هیروی سفید: HERO_NIGHT = false.
import type { CSSProperties } from 'react'
import { branding } from '@/config/branding'

export const HERO_NIGHT = true

// جوهر روی مشکی: سفیدِ کمی سبزآبی — سبزآبی پاستیلی خالص (cream) برای متن بلند زیادی رنگی است
const NIGHT_INK = `color-mix(in srgb, ${branding.colors.cream} 35%, ${branding.colors.paper})`

export const NIGHT_TOKENS = {
  '--lk-paper': branding.colors.night,
  '--lk-ink': NIGHT_INK,
  '--lk-ink-muted': `color-mix(in srgb, ${NIGHT_INK} 62%, transparent)`,
  '--lk-accent': branding.colors.gold,
  '--lk-line': `color-mix(in srgb, ${branding.colors.cream} 12%, transparent)`,
  // لبه‌ی کم‌رنگ کارت‌های سرمه‌ای تا روی مشکی گم نشوند (مثل کاشی‌های تیره‌ی الگو)
  '--lk-edge': `color-mix(in srgb, ${branding.colors.cream} 14%, transparent)`,
} as CSSProperties
