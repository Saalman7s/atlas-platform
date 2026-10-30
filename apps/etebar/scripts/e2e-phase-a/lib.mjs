// E2E driver helpers for etebar dev (port 4100). Synthetic data only — never real people.
import { execFileSync } from 'node:child_process'

export const BASE = process.env.BASE ?? 'http://localhost:4100'

export function sql(query) {
  return execFileSync('docker', ['exec', 'atlas-postgres-dev', 'psql', '-U', 'atlas', '-d', 'etebar_db', '-Atc', query], {
    encoding: 'utf8',
  }).trim()
}

/** valid Iranian national code from a 9-digit prefix */
export function nationalCode(prefix9) {
  const d = prefix9.split('').map(Number)
  const s = d.reduce((acc, v, i) => acc + v * (10 - i), 0) % 11
  return prefix9 + String(s < 2 ? s : 11 - s)
}

/** latest OTP for a mobile, read from the DB (never printed) */
export function latestOtp(mobile) {
  return sql(`select code from "OTP" where mobile='${mobile}' and "isUsed"=false order by "createdAt" desc limit 1`)
}

export class Client {
  constructor(name) {
    this.name = name
    this.jar = new Map()
  }
  cookieHeader() {
    return [...this.jar].map(([k, v]) => `${k}=${v}`).join('; ')
  }
  store(res) {
    for (const c of res.headers.getSetCookie?.() ?? []) {
      const [pair] = c.split(';')
      const i = pair.indexOf('=')
      this.jar.set(pair.slice(0, i), pair.slice(i + 1))
    }
  }
  async req(method, path, body, { form, raw } = {}) {
    const headers = { cookie: this.cookieHeader() }
    let payload
    if (form) payload = form
    else if (body !== undefined) {
      headers['content-type'] = 'application/json'
      payload = JSON.stringify(body)
    }
    const res = await fetch(BASE + path, { method, headers, body: payload, redirect: 'manual' })
    this.store(res)
    if (raw) return res
    const text = await res.text()
    let json
    try { json = JSON.parse(text) } catch { json = text.slice(0, 300) }
    return { status: res.status, json, location: res.headers.get('location') }
  }
  async signIn(provider, fields) {
    const csrf = await this.req('GET', '/api/auth/csrf')
    const params = new URLSearchParams({ ...fields, csrfToken: csrf.json.csrfToken, json: 'true' })
    const res = await fetch(`${BASE}/api/auth/callback/${provider}`, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded', cookie: this.cookieHeader() },
      body: params,
      redirect: 'manual',
    })
    this.store(res)
    const s = await this.req('GET', '/api/auth/session')
    return s.json?.user ?? null
  }
}

export const results = []
export function check(id, label, ok, detail = '') {
  results.push({ id, label, ok, detail })
  console.log(`${ok ? '✅' : '❌'} [${id}] ${label}${detail ? ' — ' + detail : ''}`)
  return ok
}
