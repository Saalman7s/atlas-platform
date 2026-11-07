// Shared headless-browser helpers for the ETB-M8 integrated verification (no MCP).
import { createRequire } from 'node:module'

const WT = process.env.WT ?? '/home/tech01/projects/atlas-platform/.claude/worktrees/etb-m7/'
const require = createRequire(WT)
const { chromium } = require(WT + 'node_modules/.pnpm/playwright-core@1.49.0/node_modules/playwright-core')

export const BASE = process.env.BASE ?? 'http://localhost:4100'
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

export async function launch() {
  return chromium.launch({ channel: 'chrome', headless: true })
}

/** UI login via the login page (phone then password). Returns true when it lands on the dashboard. */
export async function uiLogin(ctx, phone, password) {
  const page = await ctx.newPage()
  await page.goto(BASE + '/login')
  await page.fill('#phone', phone)
  await page.locator('button[type=submit]').first().click()
  await page.waitForSelector('#password', { timeout: 15000 })
  await page.fill('#password', password)
  await page.locator('button[type=submit]').first().click()
  let ok = false
  try {
    await page.waitForURL(/dashboard/, { timeout: 30000 })
    ok = true
  } catch {}
  await page.close()
  return ok
}
