// Source: apps/mizban/next.config.ts
import type { NextConfig } from 'next'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const currentDir = dirname(fileURLToPath(import.meta.url))

const nextConfig: NextConfig = {
 output: 'standalone',
 outputFileTracingRoot: resolve(currentDir, '../..'),
 // Next's file tracer misses the generated Prisma client (it lives outside
 // this app's own directory tree, in the monorepo-root node_modules, and
 // its real entrypoint isn't reachable via static analysis) — force-include
 // it so `standalone` output actually has it. @prisma/adapter-pg and
 // @prisma/client-runtime-utils are handled separately in
 // docker/prod/Dockerfile via `pnpm deploy` (NOT included here — Next's
 // partial trace of them collides with that deploy's copy at build time).
 outputFileTracingIncludes: {
   '/**': ['../../node_modules/@prisma/smart-org-client/**/*'],
 },
 images: {},
 // پنل روی سرور دفتر با `next dev` بالاست و از LAN/فیبر باز می‌شود. بدون این، Next
 // اسکریپت‌های dev (HMR/هیدریشن) را برای مبدأ غیر-localhost می‌بندد و فرم ورود
 // به‌جای fetch یک GET ساده می‌زند (رمز در URL!). CORE-M31. دو مبدأ تازه برای Origin ی وایرگارد و دامنه (CORE-M52).
 allowedDevOrigins: ['192.168.1.5', '192.168.2.11', '192.168.2.8', '10.9.0.10', '10.0.0.11', 'smart.aatilis.ir', 'nightly.smart.aatilis.ir'],
 // @atlas/workspace's `main` points at src/.ts (same kind of package as
 // @atlas/database etc.) — card ۵ تلهٔ ۳: اگر این‌جا نیاد، dev کار می‌کند و
 // ایمیج پروداکشن (Node خالی، بدون ts-node) می‌شکند. باید کنار
 // tsconfig.json → compilerOptions.paths هم بیاید.
 transpilePackages: [
   '@atlas/database', '@atlas/auth', '@atlas/types', '@atlas/config',
   '@atlas/ui', '@atlas/persian-date', '@atlas/workspace', '@atlas/s3',
   '@atlas/voice',
 ],
  turbopack: {
    // بدون این، Turbopack وقتی این اپ داخل یک git worktree اجرا می‌شود چون هم worktree و هم
    // چک‌اوت اصلی pnpm-lock.yaml دارند، به‌اشتباه چک‌اوت اصلی را به‌عنوان workspace root انتخاب
    // می‌کند و در نتیجه .env.local/.env.development از مسیر غلط خوانده می‌شوند.
    root: resolve(currentDir, '../..'),
  },
}

export default nextConfig
