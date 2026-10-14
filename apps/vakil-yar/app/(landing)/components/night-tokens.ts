// هیروی مشکی — آزمایش ۱۴۰۵/۰۷/۲۲ («بک‌گراند هیرو را مشکی کن ببینم چطور میشه»، سعید).
// به‌جای کلاس‌های جدا، توکن‌های `--lk-*` در محدوده‌ی هیرو (و هدرِ بالای آن) برعکس می‌شوند تا همان
// کلاس‌ها روی مشکی درست دربیایند. برگشت به هیروی سفید: HERO_NIGHT = false.
import type { CSSProperties } from 'react'
import { branding } from '@/config/branding'

export const HERO_NIGHT = true

export const NIGHT_TOKENS = {
  '--lk-paper': branding.colors.night,
  '--lk-ink': branding.colors.cream,
  '--lk-ink-muted': `color-mix(in srgb, ${branding.colors.cream} 62%, transparent)`,
  '--lk-accent': branding.colors.gold,
  '--lk-line': `color-mix(in srgb, ${branding.colors.cream} 12%, transparent)`,
  // لبه‌ی کم‌رنگ کارت‌های سرمه‌ای تا روی مشکی گم نشوند (مثل کاشی‌های تیره‌ی الگو)
  '--lk-edge': `color-mix(in srgb, ${branding.colors.cream} 14%, transparent)`,
} as CSSProperties
