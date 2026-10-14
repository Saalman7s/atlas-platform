// هیروی مشکی — ۱۴۰۵/۰۷/۲۲، تأییدشده‌ی سعید («هیرو مشکی بمانه، تأیید شد»).
// به‌جای کلاس‌های جدا، توکن‌های `--lk-*` در محدوده‌ی هیرو برعکس می‌شوند تا همان
// کلاس‌ها روی مشکی درست دربیایند. برگشت به هیروی سفید: HERO_NIGHT = false.
import type { CSSProperties } from 'react'
import { branding } from '@/config/branding'

export const HERO_NIGHT = true

// جوهر روی مشکی: سفید — متن دکمه‌های سرمه‌ای هم سفید (سعید ۱۴۰۵/۰۷/۲۲)
const NIGHT_INK = branding.colors.paper

export const NIGHT_TOKENS = {
  '--lk-paper': branding.colors.night,
  '--lk-ink': NIGHT_INK,
  '--lk-ink-muted': `color-mix(in srgb, ${NIGHT_INK} 62%, transparent)`,
  '--lk-accent': branding.colors.gold,
  '--lk-line': `color-mix(in srgb, ${branding.colors.cream} 12%, transparent)`,
  // لبه‌ی کم‌رنگ کارت‌های سرمه‌ای تا روی مشکی گم نشوند (مثل کاشی‌های تیره‌ی الگو)
  // سفید، نه سبز (سعید: «border دور سرمه‌ای‌ها همون سفید باشه»)
  '--lk-edge': `color-mix(in srgb, ${branding.colors.paper} 30%, transparent)`,
} as CSSProperties
