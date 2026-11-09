// Card 17 (BRB-M1) — Next.js PWA manifest, served at /manifest.webmanifest.
// background_color: --background token = var(--color-white) = #ffffff (config.reui.css:5)
// theme_color: --primary token = var(--color-blue-500) = #3b82f6 (config.reui.css:11)
// Do NOT add a <link rel="manifest"> — Next.js injects it automatically when this file is present.
import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'بارنامه — سامانه مدیریت بارنامه',
    short_name: 'بارنامه',
    description: 'سامانه مدیریت بارنامه باربری',
    start_url: '/dashboard',
    display: 'standalone',
    orientation: 'portrait',
    lang: 'fa',
    dir: 'rtl',
    background_color: '#ffffff',
    theme_color: '#3b82f6',
    icons: [
      {
        src: '/icons/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
      },
      {
        src: '/icons/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  }
}
