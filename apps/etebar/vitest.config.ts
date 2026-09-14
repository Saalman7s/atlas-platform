// الگو: apps/bazaar/vitest.config.ts — tsconfig `paths` فقط سمت TypeScript/Next اعمال می‌شود،
// پس alias `@` برای ماژول‌های زیر تست (مثل `lib/personnel/roster-import/*`) باید این‌جا هم تعریف شود.
import { defineConfig } from 'vitest/config'
import path from 'node:path'

export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
    },
  },
})
