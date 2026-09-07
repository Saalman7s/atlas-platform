// تا امروز هیچ تستی از مرز alias عبور نمی‌کرد (همه یا self-contained بودند یا فقط
// import نسبی داشتند)، پس این فایل هم لازم نبود. فیچر واحد واقعی اولین‌بار است که یک
// ماژول (`lib/purchasing/compute-items.ts`) با `@/...` import را زیر تست می‌برد —
// بدون این alias، همان import در vitest با «Cannot find package» شکست می‌خورد، چون
// tsconfig `paths` فقط سمت TypeScript/Next اعمال می‌شود، نه سمت خودِ vitest.
import { defineConfig } from 'vitest/config'
import path from 'node:path'

export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
    },
  },
})
