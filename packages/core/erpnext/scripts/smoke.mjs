#!/usr/bin/env node
// اسکریپت دود — روی dist بیلدشده اجرا می‌شود:
//   pnpm --filter @atlas/erpnext build && pnpm --filter @atlas/erpnext smoke
//
// کلیدها از apps/smart-org/.env.local (اگر هست) یا env ی پوسته می‌آیند:
//   ERPNEXT_DEV_BASE_URL, ERPNEXT_DEV_HOST (اختیاری), ERPNEXT_PROVISIONER_API_KEY, ERPNEXT_PROVISIONER_API_SECRET
//
// نبود کلیدها خطا نیست — یعنی سایت dev ی ERPNext هنوز با کارت ۱ ی CORE بالا نیامده.

import { existsSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const require = createRequire(import.meta.url)

function loadEnvFile(path) {
  if (!existsSync(path)) return
  for (const line of readFileSync(path, 'utf8').split('\n')) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const eq = trimmed.indexOf('=')
    if (eq === -1) continue
    const key = trimmed.slice(0, eq).trim()
    if (process.env[key] !== undefined) continue
    process.env[key] = trimmed.slice(eq + 1).trim()
  }
}

loadEnvFile(resolve(here, '../../../../apps/smart-org/.env.local'))

const baseUrl = process.env.ERPNEXT_DEV_BASE_URL
const apiKey = process.env.ERPNEXT_PROVISIONER_API_KEY
const apiSecret = process.env.ERPNEXT_PROVISIONER_API_SECRET

if (!baseUrl || !apiKey || !apiSecret) {
  console.log('منتظر کارت ۱ — ERPNEXT_DEV_BASE_URL/ERPNEXT_PROVISIONER_API_KEY/ERPNEXT_PROVISIONER_API_SECRET تنظیم نشده‌اند.')
  process.exit(0)
}

const { createErpClient, isErpUnavailable } = require(resolve(here, '../dist/index.js'))

const client = createErpClient({
  baseUrl,
  host: process.env.ERPNEXT_DEV_HOST,
  auth: { apiKey, apiSecret },
})

try {
  const projects = await client.getList('Project', { fields: ['name'], limit: 5 })
  console.log(`OK — ${projects.length} پروژه:`, projects)
} catch (error) {
  if (isErpUnavailable(error)) {
    console.log('ERP در دسترس نیست:', error.message)
    process.exit(0)
  }
  throw error
}
