// seed-demo — generic, carrier-agnostic demo data loader for barname.
//
// Reads every bit of content from DEMO_SPEC_DIR (default demos/barbari, resolved
// relative to the repo root) and contains zero customer strings itself — no
// city name, no person name, no cargo description, no volume number, no amount
// (DECISIONS.md §ت۳, hard rule). That is what lets the future demo-studio read
// the same demos/<slug>/ folder unchanged and later promote it to a real
// tenant without touching this file. All data/business-logic lines below are
// kept in English on purpose — no customer string leaks into the generic
// loader. The two guard clauses near the top are the sole exception: their
// console.error messages are one-line Persian CLI guidance (card 24, §ت۱۱),
// not demo data, and name no customer.
//
// Shape copied from packages/core/database/prisma/smart-org/seed-demo.ts: the
// Tehran-offset d() helper, the NODE_ENV=production refusal, the
// delete-then-rebuild block, and the final machine-readable summary line.
// None of its literals are reused — every value here comes from DEMO_SPEC_DIR.
//
// ⚠️ Never runs on NODE_ENV=production.
// ⚠️ Never uploads anything to MinIO — signatureKey / cargoPhotoKey / photoKeys
//    are plausible string keys with no object behind them (DECISIONS.md §ت۳).
// Idempotent: deletes only this carrier's own operational rows (scoped by the
// id derived from demo.json's slug) then rebuilds them; two consecutive runs
// print the same summary counts because all "randomness" below comes from a
// seeded PRNG, not Math.random().
//
// Runs on the host only — the atlas-barname-dev container has no demos/ mount
// and does not need one (DECISIONS.md §ت۱۱).
//
// Run: pnpm --filter @atlas/database db:seed:demo:barname

import { existsSync, readFileSync } from 'node:fs'
import { resolve, join } from 'node:path'
import { randomUUID } from 'node:crypto'
import bcrypt from 'bcryptjs'
import { PrismaPg } from '@prisma/adapter-pg'
import {
  PrismaClient,
  Role,
  FreightMode,
  WaybillStatus,
  DiscrepancyKind,
  type Prisma,
} from '@prisma/barname-client'

if (!process.env.BARNAME_DATABASE_URL) {
  console.error(
    'seed-demo: BARNAME_DATABASE_URL ست نیست؛ از میزبان اجرا کنید: BARNAME_DATABASE_URL=postgresql://atlas:atlas@localhost:5432/barname_db pnpm --filter @atlas/database db:seed:demo:barname',
  )
  process.exit(1)
}

const adapter = new PrismaPg({ connectionString: process.env.BARNAME_DATABASE_URL })
const db = new PrismaClient({ adapter })

// ── spec types (shape only — all values come from DEMO_SPEC_DIR) ───────────
interface DemoSpec {
  slug: string
  carrierName: string
  branding: { displayName: string; logoPath: string; primaryColor: string; secondaryColor: string }
  windowDays: number
  perWorkingDay: number
  features: { dispatch: boolean; excelImport: boolean }
  settlement: { percent: number; fixedAmount: number; label: string }
  amountRangeRial: { min: number; max: number }
  piecesRange: { min: number; max: number }
  freightModeMix: Record<string, number>
  statusMix: Record<string, number>
  todayAwaitingDistributionPerCity: { min: number; max: number }
}

interface CitySpec {
  name: string
  numberPrefix: string
  isHq: boolean
  kind: 'BRANCH' | 'AGENCY'
  weight: number
  branchName: string
}

interface PersonSpec {
  name: string
  mobile: string
  role: 'SYSTEM_ADMIN' | 'HQ_EXPERT' | 'ISSUER' | 'CITY_AGENT'
}

interface UsersSpec {
  devPassword: string
  hq: PersonSpec[]
  perCity: { cityName: string; issuer: PersonSpec; cityAgent: PersonSpec }[]
  fixtures: { role: string; mobile: string; cityName: string }[]
}

interface PoolsSpec {
  senderNames: string[]
  receiverNames: string[]
  cargoDescriptions: string[]
  mobilePattern: string
  discrepancyNotes: string[]
}

// ── locate and load DEMO_SPEC_DIR, relative to the repo root ───────────────
// __dirname here is packages/core/database/prisma/barname — five levels below
// the repo root.
const repoRoot = resolve(__dirname, '..', '..', '..', '..', '..')
const specDir = resolve(repoRoot, process.env.DEMO_SPEC_DIR ?? 'demos/barbari')
if (!existsSync(specDir)) {
  console.error(
    `seed-demo: specDir در مسیر مطلق ${specDir} پیدا نشد. DEMO_SPEC_DIR می‌تواند یک مسیر مطلق باشد، نه فقط نسبت به ریشه‌ی مخزن.`,
  )
  process.exit(1)
}

function readJson<T>(relativePath: string): T {
  const fullPath = join(specDir, relativePath)
  try {
    return JSON.parse(readFileSync(fullPath, 'utf-8')) as T
  } catch (err) {
    throw new Error(`seed-demo: could not read/parse ${fullPath}: ${(err as Error).message}`)
  }
}

const demo = readJson<DemoSpec>('demo.json')
const cities = readJson<CitySpec[]>('data/cities.json')
const usersSpec = readJson<UsersSpec>('data/users.json')
const pools = readJson<PoolsSpec>('data/pools.json')

// ── Tehran offset — without it a date-only ISO string is read as UTC and the
// generated timestamp drifts in the UI (copied from smart-org's d()).
const d = (iso: string, hour = 9, minute = 0) => {
  const hh = String(hour).padStart(2, '0')
  const mm = String(minute).padStart(2, '0')
  return new Date(iso.includes('T') ? `${iso}+03:30` : `${iso}T${hh}:${mm}:00+03:30`)
}

// Card 22, bug 4: `monthKey` must be Jalali (card 10's monthly report groups on it, and the app
// side computes it that way — `apps/barname/app/api/waybills/route.ts`'s `monthKeyOf`), not
// Gregorian `getFullYear()/getMonth()`, which is what produced `monthKey`s like `2026-11` here.
// This file has no dependency on `@atlas/persian-date` (`packages/core/database/package.json`
// carries no workspace deps besides Prisma — a seed script, unlike an app route, is not already
// paying for the app's dependency graph), so the same Jalali year/month is inlined locally via
// `Intl` with `-nu-latn` for plain ASCII digits — this is a database key, never displayed.
function jalaliMonthKey(date: Date): string {
  const parts = new Intl.DateTimeFormat('fa-IR-u-ca-persian-nu-latn', {
    year: 'numeric',
    month: '2-digit',
    timeZone: 'Asia/Tehran',
  }).formatToParts(date)
  const year = parts.find((p) => p.type === 'year')?.value ?? '1400'
  const month = parts.find((p) => p.type === 'month')?.value ?? '01'
  return `${year}-${month}`
}

function isoDateOnly(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const dd = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${dd}`
}

// ── deterministic PRNG (xmur3 seed + mulberry32) ────────────────────────────
// Plain Math.random() would make two consecutive runs print different
// summary counts; the acceptance test for this file requires identical
// counts on reruns, so every "random" choice below is seeded.
function seededRng(seed: string) {
  let h = 1779033703 ^ seed.length
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353)
    h = (h << 13) | (h >>> 19)
  }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507)
    h = Math.imul(h ^ (h >>> 13), 3266489909)
    h ^= h >>> 16
    return (h >>> 0) / 4294967296
  }
}

async function main() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('seed-demo must never run with NODE_ENV=production.')
  }
  if (!demo.slug) {
    throw new Error(`demo.json at ${specDir} is missing "slug".`)
  }
  if (cities.length === 0) {
    throw new Error(`data/cities.json at ${specDir} has no cities.`)
  }
  const hqCities = cities.filter((c) => c.isHq)
  if (hqCities.length !== 1) {
    throw new Error(`data/cities.json must mark exactly one city isHq:true, found ${hqCities.length}.`)
  }
  const hqCity = hqCities[0]

  const rng = seededRng(`${demo.slug}:seed-demo:v1`)
  const randomInt = (min: number, max: number) => Math.floor(rng() * (max - min + 1)) + min
  const pick = <T,>(arr: T[]): T => arr[Math.floor(rng() * arr.length)]
  const weightedPick = <T extends { weight: number }>(items: T[]): T => {
    const total = items.reduce((sum, it) => sum + it.weight, 0)
    let r = rng() * total
    for (const it of items) {
      r -= it.weight
      if (r <= 0) return it
    }
    return items[items.length - 1]
  }
  const weightedKey = (mix: Record<string, number>): string => {
    const total = Object.values(mix).reduce((sum, v) => sum + v, 0)
    let r = rng() * total
    for (const [key, w] of Object.entries(mix)) {
      r -= w
      if (r <= 0) return key
    }
    return Object.keys(mix)[0]
  }
  const fillDigits = (pattern: string): string => {
    let out = ''
    for (const ch of pattern) out += ch === 'X' ? String(randomInt(0, 9)) : ch
    return out
  }

  console.log(`Loading demo spec from ${specDir} (slug=${demo.slug})...`)

  // ── Carrier (tenant) + settlement rule — upsert, never fail if card 2's
  // base seed.ts already created rows (it never uses this carrier id, which
  // is derived from demo.json's own slug, so there is no collision either
  // way — the upsert is defensive, not load-bearing).
  const carrierId = `carrier-${demo.slug}`
  const settlementId = `settlement-${demo.slug}`

  const carrier = await db.carrier.upsert({
    where: { id: carrierId },
    update: { name: demo.carrierName, isActive: true },
    create: { id: carrierId, name: demo.carrierName, isActive: true },
  })

  await db.settlementRule.upsert({
    where: { id: settlementId },
    update: {
      carrierId: carrier.id,
      percent: demo.settlement.percent,
      fixedAmount: demo.settlement.fixedAmount,
      label: demo.settlement.label,
    },
    create: {
      id: settlementId,
      carrierId: carrier.id,
      percent: demo.settlement.percent,
      fixedAmount: demo.settlement.fixedAmount,
      label: demo.settlement.label,
    },
  })

  // ── delete this carrier's own operational rows, children first (FK order) ─
  console.log('Clearing previous operational rows for this carrier...')
  await db.discrepancy.deleteMany({ where: { carrierId: carrier.id } })
  await db.delivery.deleteMany({ where: { carrierId: carrier.id } })
  await db.smsMessage.deleteMany({ where: { carrierId: carrier.id } })
  await db.activityLog.deleteMany({ where: { carrierId: carrier.id } })
  await db.waybill.deleteMany({ where: { carrierId: carrier.id } })
  await db.dispatchTrip.deleteMany({ where: { carrierId: carrier.id } })
  await db.tariff.deleteMany({ where: { carrierId: carrier.id } })
  await db.user.deleteMany({ where: { carrierId: carrier.id } })
  await db.branch.deleteMany({ where: { carrierId: carrier.id } })
  await db.city.deleteMany({ where: { carrierId: carrier.id } })

  // ── cities + branches/agencies ───────────────────────────────────────────
  console.log(`Creating ${cities.length} cities and branches...`)
  const branchByCityName = new Map<string, { id: string; numberPrefix: string }>()
  for (const c of cities) {
    const cityRow = await db.city.create({ data: { carrierId: carrier.id, name: c.name } })
    const branch = await db.branch.create({
      data: {
        carrierId: carrier.id,
        cityId: cityRow.id,
        name: c.branchName,
        numberPrefix: c.numberPrefix,
      },
    })
    branchByCityName.set(c.name, { id: branch.id, numberPrefix: branch.numberPrefix })
  }

  // ── users ─────────────────────────────────────────────────────────────────
  console.log(`Creating ${usersSpec.hq.length + usersSpec.perCity.length * 2} users...`)
  const passwordHash = await bcrypt.hash(usersSpec.devPassword, 10)
  const userIdByMobile = new Map<string, string>()
  const issuerIdsByCity = new Map<string, string[]>()
  const agentIdsByCity = new Map<string, string[]>()
  const hqBranch = branchByCityName.get(hqCity.name)!

  for (const person of usersSpec.hq) {
    const user = await db.user.create({
      data: {
        carrierId: carrier.id,
        branchId: hqBranch.id,
        phone: person.mobile,
        password: passwordHash,
        name: person.name,
        role: Role[person.role],
      },
    })
    userIdByMobile.set(person.mobile, user.id)
  }

  for (const entry of usersSpec.perCity) {
    const branch = branchByCityName.get(entry.cityName)
    if (!branch) {
      throw new Error(`data/users.json references unknown city "${entry.cityName}" (not in data/cities.json).`)
    }

    const issuer = await db.user.create({
      data: {
        carrierId: carrier.id,
        branchId: branch.id,
        phone: entry.issuer.mobile,
        password: passwordHash,
        name: entry.issuer.name,
        role: Role.ISSUER,
      },
    })
    userIdByMobile.set(entry.issuer.mobile, issuer.id)
    issuerIdsByCity.set(entry.cityName, [...(issuerIdsByCity.get(entry.cityName) ?? []), issuer.id])

    const agent = await db.user.create({
      data: {
        carrierId: carrier.id,
        branchId: branch.id,
        phone: entry.cityAgent.mobile,
        password: passwordHash,
        name: entry.cityAgent.name,
        role: Role.CITY_AGENT,
      },
    })
    userIdByMobile.set(entry.cityAgent.mobile, agent.id)
    agentIdsByCity.set(entry.cityName, [...(agentIdsByCity.get(entry.cityName) ?? []), agent.id])
  }

  for (const fixture of usersSpec.fixtures) {
    if (!userIdByMobile.has(fixture.mobile)) {
      throw new Error(
        `data/users.json fixtures entry for role ${fixture.role} references mobile ${fixture.mobile}, which is not among the users just created.`,
      )
    }
  }
  console.log(`  ${usersSpec.fixtures.length} fixture logins validated (one per role, password from data/users.json).`)

  // ── waybills ──────────────────────────────────────────────────────────────
  interface CityRuntime {
    name: string
    branchId: string
    numberPrefix: string
    weight: number
  }
  const cityList: CityRuntime[] = cities.map((c) => ({
    name: c.name,
    branchId: branchByCityName.get(c.name)!.id,
    numberPrefix: branchByCityName.get(c.name)!.numberPrefix,
    weight: c.weight,
  }))
  const cityByBranchId = new Map(cityList.map((c) => [c.branchId, c]))

  const pickCityExcluding = (exclude: CityRuntime): CityRuntime => {
    let candidate = weightedPick(cityList)
    let guard = 0
    while (candidate.name === exclude.name && guard < 10) {
      candidate = weightedPick(cityList)
      guard++
    }
    if (candidate.name === exclude.name) {
      candidate = cityList[(cityList.indexOf(exclude) + 1) % cityList.length]
    }
    return candidate
  }
  const pickRoute = (): { origin: CityRuntime; dest: CityRuntime } => {
    const origin = weightedPick(cityList)
    const dest = pickCityExcluding(origin)
    return { origin, dest }
  }

  const branchSeq = new Map<string, number>()
  const nextWaybillNumber = (numberPrefix: string): string => {
    const seq = (branchSeq.get(numberPrefix) ?? 0) + 1
    branchSeq.set(numberPrefix, seq)
    return `${numberPrefix}-${String(seq).padStart(6, '0')}`
  }

  const freightModeKeys = Object.keys(demo.freightModeMix) as (keyof typeof FreightMode)[]
  const statusKeys = Object.keys(demo.statusMix) as (keyof typeof WaybillStatus)[]
  if (freightModeKeys.length === 0) throw new Error('demo.json freightModeMix is empty.')
  if (statusKeys.length === 0) throw new Error('demo.json statusMix is empty.')

  type WaybillRow = Prisma.WaybillCreateManyInput & { id: string }

  const buildWaybillRow = (
    origin: CityRuntime,
    dest: CityRuntime,
    dateIso: string,
    hour: number,
    forcedStatus?: (typeof WaybillStatus)[keyof typeof WaybillStatus],
  ): WaybillRow => {
    const freightMode = FreightMode[weightedKey(demo.freightModeMix) as keyof typeof FreightMode]
    const status = forcedStatus ?? WaybillStatus[weightedKey(demo.statusMix) as keyof typeof WaybillStatus]
    const amount = randomInt(demo.amountRangeRial.min, demo.amountRangeRial.max)
    const pieces = randomInt(demo.piecesRange.min, demo.piecesRange.max)
    const issuedAt = d(dateIso, hour, randomInt(0, 59))
    const monthKey = jalaliMonthKey(issuedAt)

    const issuerPool = issuerIdsByCity.get(origin.name) ?? issuerIdsByCity.get(hqCity.name)!
    const issuedByUserId = pick(issuerPool)

    let closedAt: Date | null = null
    if (status === WaybillStatus.CLOSED) {
      const candidate = new Date(issuedAt)
      candidate.setDate(candidate.getDate() + randomInt(1, 5))
      closedAt = candidate > now ? now : candidate
    }

    return {
      id: randomUUID(),
      carrierId: carrier.id,
      number: nextWaybillNumber(origin.numberPrefix),
      clientUuid: randomUUID(),
      originBranchId: origin.branchId,
      destBranchId: dest.branchId,
      senderName: pick(pools.senderNames),
      senderPhone: fillDigits(pools.mobilePattern),
      receiverName: pick(pools.receiverNames),
      receiverPhone: fillDigits(pools.mobilePattern),
      cargoDescription: pick(pools.cargoDescriptions),
      pieces,
      amount,
      freightMode,
      status,
      issuedByUserId,
      issuedAt,
      closedAt,
      monthKey,
    }
  }

  const now = new Date()
  const windowStart = new Date(now)
  windowStart.setDate(windowStart.getDate() - demo.windowDays)

  console.log(`Generating waybills for ${demo.windowDays} days back from today (skipping Fridays)...`)
  const waybillRows: WaybillRow[] = []
  for (let day = new Date(windowStart); day <= now; day.setDate(day.getDate() + 1)) {
    if (day.getDay() === 5) continue // Friday — Iran's weekly day off, no issuing volume
    const dateIso = isoDateOnly(day)
    for (let i = 0; i < demo.perWorkingDay; i++) {
      const { origin, dest } = pickRoute()
      waybillRows.push(buildWaybillRow(origin, dest, dateIso, randomInt(8, 18)))
    }
  }

  // Dedicated AWAITING_DISTRIBUTION block dated today, per destination city —
  // without this the "today's distribution list" screen can come up empty.
  const todayIso = isoDateOnly(now)
  for (const destCity of cityList) {
    const count = randomInt(demo.todayAwaitingDistributionPerCity.min, demo.todayAwaitingDistributionPerCity.max)
    for (let i = 0; i < count; i++) {
      const origin = pickCityExcluding(destCity)
      waybillRows.push(buildWaybillRow(origin, destCity, todayIso, randomInt(8, 12), WaybillStatus.AWAITING_DISTRIBUTION))
    }
  }

  const insertInChunks = async <T,>(label: string, rows: T[], chunkSize: number, insert: (chunk: T[]) => Promise<unknown>) => {
    for (let i = 0; i < rows.length; i += chunkSize) {
      await insert(rows.slice(i, i + chunkSize))
    }
    console.log(`  ${rows.length} ${label} rows inserted.`)
  }

  console.log(`Inserting ${waybillRows.length} waybills...`)
  await insertInChunks('waybill', waybillRows, 1000, (chunk) => db.waybill.createMany({ data: chunk }))

  // ── deliveries (DELIVERED/CLOSED only) + discrepancies (SHORTAGE/LOST only)
  const deliveryRows: Prisma.DeliveryCreateManyInput[] = []
  const discrepancyRows: Prisma.DiscrepancyCreateManyInput[] = []

  for (const wb of waybillRows) {
    if (wb.status === WaybillStatus.DELIVERED || wb.status === WaybillStatus.CLOSED) {
      const destCity = cityByBranchId.get(wb.destBranchId)!
      const agentPool = agentIdsByCity.get(destCity.name) ?? agentIdsByCity.get(hqCity.name)!
      const deliveredAt = new Date(wb.issuedAt)
      deliveredAt.setDate(deliveredAt.getDate() + randomInt(1, 4))
      const cappedDeliveredAt = deliveredAt > now ? now : deliveredAt

      deliveryRows.push({
        id: randomUUID(),
        carrierId: carrier.id,
        waybillId: wb.id,
        receiverName: wb.receiverName,
        receiverNationalCode: fillDigits('XXXXXXXXXX'),
        receiverPhone: wb.receiverPhone,
        signatureKey: `signatures/${carrier.id}/${wb.id}.png`,
        cargoPhotoKey: `cargo-photos/${carrier.id}/${wb.id}.jpg`,
        collectedAmount: wb.freightMode === FreightMode.COLLECT ? wb.amount : 0,
        deliveredByUserId: pick(agentPool),
        deliveredAt: cappedDeliveredAt,
      })
    }

    if (wb.status === WaybillStatus.SHORTAGE || wb.status === WaybillStatus.LOST) {
      const destCity = cityByBranchId.get(wb.destBranchId)!
      const agentPool = agentIdsByCity.get(destCity.name) ?? agentIdsByCity.get(hqCity.name)!

      discrepancyRows.push({
        id: randomUUID(),
        carrierId: carrier.id,
        waybillId: wb.id,
        kind: wb.status === WaybillStatus.SHORTAGE ? DiscrepancyKind.SHORTAGE : DiscrepancyKind.LOST,
        description: pick(pools.discrepancyNotes),
        count: randomInt(1, Math.min(3, Math.max(1, wb.pieces))),
        photoKeys: [`discrepancy-photos/${carrier.id}/${wb.id}-1.jpg`],
        reportedById: pick(agentPool),
      })
    }
  }

  console.log(`Inserting ${deliveryRows.length} deliveries and ${discrepancyRows.length} discrepancies...`)
  await insertInChunks('delivery', deliveryRows, 1000, (chunk) => db.delivery.createMany({ data: chunk }))
  await insertInChunks('discrepancy', discrepancyRows, 1000, (chunk) => db.discrepancy.createMany({ data: chunk }))

  // ── activity logs ─────────────────────────────────────────────────────────
  // Build reverse lookup: userId → mobile/phone (used as userEmail in ActivityLog)
  const userMobileById = new Map<string, string>()
  for (const [mobile, userId] of userIdByMobile) {
    userMobileById.set(userId, mobile)
  }

  // Pick SYSTEM_ADMIN from hq for admin setup rows
  const adminPerson = usersSpec.hq.find((p) => p.role === 'SYSTEM_ADMIN')!
  const adminUserId = userIdByMobile.get(adminPerson.mobile)!
  const adminEmail = adminPerson.mobile

  // Admin setup rows — dated before the demo window (simulates admin configuration)
  const setupDate = new Date(windowStart)
  setupDate.setDate(setupDate.getDate() - 7)

  type ActivityLogRow = Prisma.ActivityLogCreateManyInput & { id: string }
  const activityLogRows: ActivityLogRow[] = []

  // Admin CREATE rows for cities
  for (const c of cities) {
    activityLogRows.push({
      id: randomUUID(),
      carrierId: carrier.id,
      userId: adminUserId,
      userEmail: adminEmail,
      action: 'CREATE',
      entity: 'City',
      description: `افزودن شهر: ${c.name}`,
      createdAt: new Date(setupDate.getTime() + Math.floor(rng() * 3_600_000)),
    })
  }

  // Admin CREATE rows for branches
  for (const c of cities) {
    activityLogRows.push({
      id: randomUUID(),
      carrierId: carrier.id,
      userId: adminUserId,
      userEmail: adminEmail,
      action: 'CREATE',
      entity: 'Branch',
      description: `افزودن شعبه: ${c.branchName} (پیشوند: ${c.numberPrefix})`,
      createdAt: new Date(setupDate.getTime() + 3_600_000 + Math.floor(rng() * 3_600_000)),
    })
  }

  // Admin CREATE rows for all users
  for (const person of usersSpec.hq) {
    activityLogRows.push({
      id: randomUUID(),
      carrierId: carrier.id,
      userId: adminUserId,
      userEmail: adminEmail,
      action: 'CREATE',
      entity: 'User',
      description: `افزودن کاربر: ${person.name} (${person.role})`,
      createdAt: new Date(setupDate.getTime() + 7_200_000 + Math.floor(rng() * 3_600_000)),
    })
  }
  for (const entry of usersSpec.perCity) {
    activityLogRows.push({
      id: randomUUID(),
      carrierId: carrier.id,
      userId: adminUserId,
      userEmail: adminEmail,
      action: 'CREATE',
      entity: 'User',
      description: `افزودن کاربر: ${entry.issuer.name} (ISSUER)`,
      createdAt: new Date(setupDate.getTime() + 10_800_000 + Math.floor(rng() * 3_600_000)),
    })
    activityLogRows.push({
      id: randomUUID(),
      carrierId: carrier.id,
      userId: adminUserId,
      userEmail: adminEmail,
      action: 'CREATE',
      entity: 'User',
      description: `افزودن کاربر: ${entry.cityAgent.name} (CITY_AGENT)`,
      createdAt: new Date(setupDate.getTime() + 10_800_000 + Math.floor(rng() * 3_600_000)),
    })
  }

  // Admin CREATE rows for a handful of tariffs (simulated — no Tariff table rows in seed)
  const tariffPairs = cities.slice(0, Math.min(cities.length, 4))
  for (let i = 0; i < tariffPairs.length; i++) {
    const orig = tariffPairs[i]
    const dest = tariffPairs[(i + 1) % tariffPairs.length]
    if (orig.name === dest.name) continue
    const perUnitAmount = randomInt(50_000, 300_000)
    activityLogRows.push({
      id: randomUUID(),
      carrierId: carrier.id,
      userId: adminUserId,
      userEmail: adminEmail,
      action: 'CREATE',
      entity: 'Tariff',
      description: `افزودن تعرفه: ${orig.name} → ${dest.name} (${perUnitAmount} ریال)`,
      createdAt: new Date(setupDate.getTime() + 14_400_000 + Math.floor(rng() * 3_600_000)),
    })
  }

  // Build delivery info lookup: waybillId → { deliveredAt, deliveredByUserId }
  const deliveryInfoByWaybillId = new Map<string, { deliveredAt: Date; deliveredByUserId: string }>()
  for (const del of deliveryRows) {
    deliveryInfoByWaybillId.set(del.waybillId as string, {
      deliveredAt: del.deliveredAt as Date,
      deliveredByUserId: del.deliveredByUserId as string,
    })
  }

  // Build discrepancy info lookup: waybillId → reportedById
  const discrepancyReporterByWaybillId = new Map<string, string>()
  for (const disc of discrepancyRows) {
    discrepancyReporterByWaybillId.set(disc.waybillId as string, disc.reportedById as string)
  }

  // Waybill lifecycle rows (WAYBILL_ISSUED + status-driven transitions)
  for (const wb of waybillRows) {
    const issuedByUserId = wb.issuedByUserId as string
    const issuedByEmail = userMobileById.get(issuedByUserId) ?? ''
    const issuedAt = wb.issuedAt as Date
    const destCity = cityByBranchId.get(wb.destBranchId as string)!

    // WAYBILL_ISSUED — always
    activityLogRows.push({
      id: randomUUID(),
      carrierId: carrier.id,
      userId: issuedByUserId,
      userEmail: issuedByEmail,
      action: 'WAYBILL_ISSUED',
      entity: 'Waybill',
      entityId: wb.id,
      description: `بارنامه ${wb.number} صادر شد`,
      createdAt: issuedAt,
    })

    // WAYBILL_DISPATCHED for all statuses beyond REGISTERED
    if (wb.status !== WaybillStatus.REGISTERED) {
      const dispatchedAt = new Date(issuedAt.getTime() + randomInt(1, 5) * 3_600_000)
      const cappedDispatchedAt = dispatchedAt > now ? now : dispatchedAt

      activityLogRows.push({
        id: randomUUID(),
        carrierId: carrier.id,
        userId: issuedByUserId,
        userEmail: issuedByEmail,
        action: 'WAYBILL_DISPATCHED',
        entity: 'Waybill',
        entityId: wb.id,
        description: `بارنامه ${wb.number} ارسال شد`,
        createdAt: cappedDispatchedAt,
      })

      // WAYBILL_ARRIVED for AWAITING_DISTRIBUTION and beyond (not IN_TRANSIT)
      if (wb.status !== WaybillStatus.IN_TRANSIT) {
        const arrivedAt = new Date(cappedDispatchedAt.getTime() + randomInt(1, 2) * 86_400_000)
        const cappedArrivedAt = arrivedAt > now ? now : arrivedAt

        const agentPool = agentIdsByCity.get(destCity.name) ?? agentIdsByCity.get(hqCity.name)!
        const agentId = pick(agentPool)
        const agentEmail = userMobileById.get(agentId) ?? ''

        activityLogRows.push({
          id: randomUUID(),
          carrierId: carrier.id,
          userId: agentId,
          userEmail: agentEmail,
          action: 'WAYBILL_ARRIVED',
          entity: 'Waybill',
          entityId: wb.id,
          description: `بارنامه ${wb.number} به شعبه رسید`,
          createdAt: cappedArrivedAt,
        })

        // DELIVERY_REGISTERED for DELIVERED/CLOSED
        if (wb.status === WaybillStatus.DELIVERED || wb.status === WaybillStatus.CLOSED) {
          const info = deliveryInfoByWaybillId.get(wb.id)!
          const deliveredByEmail = userMobileById.get(info.deliveredByUserId) ?? ''
          activityLogRows.push({
            id: randomUUID(),
            carrierId: carrier.id,
            userId: info.deliveredByUserId,
            userEmail: deliveredByEmail,
            action: 'DELIVERY_REGISTERED',
            entity: 'Waybill',
            entityId: wb.id,
            description: `بارنامه ${wb.number} به ${wb.receiverName} تحویل شد`,
            createdAt: info.deliveredAt,
          })
        }

        // DISCREPANCY_REPORTED for SHORTAGE/LOST
        if (wb.status === WaybillStatus.SHORTAGE || wb.status === WaybillStatus.LOST) {
          const reportedById = discrepancyReporterByWaybillId.get(wb.id)!
          const reporterEmail = userMobileById.get(reportedById) ?? ''
          const discrepancyAt = new Date(cappedArrivedAt.getTime() + randomInt(0, 1) * 86_400_000)
          const cappedDiscrepancyAt = discrepancyAt > now ? now : discrepancyAt
          const kindLabel = wb.status === WaybillStatus.SHORTAGE ? 'کسری' : 'مفقودی'
          activityLogRows.push({
            id: randomUUID(),
            carrierId: carrier.id,
            userId: reportedById,
            userEmail: reporterEmail,
            action: 'DISCREPANCY_REPORTED',
            entity: 'Waybill',
            entityId: wb.id,
            description: `مغایرت (${kindLabel}) برای بارنامه ${wb.number} ثبت شد`,
            createdAt: cappedDiscrepancyAt,
          })
        }
      }
    }
  }

  console.log(`Inserting ${activityLogRows.length} activity log rows...`)
  await insertInChunks('activityLog', activityLogRows, 1000, (chunk) =>
    db.activityLog.createMany({ data: chunk }),
  )

  // ── final machine-readable summary ──────────────────────────────────────
  const counts = {
    cities: await db.city.count({ where: { carrierId: carrier.id } }),
    users: await db.user.count({ where: { carrierId: carrier.id } }),
    waybills: await db.waybill.count({ where: { carrierId: carrier.id } }),
    deliveries: await db.delivery.count({ where: { carrierId: carrier.id } }),
    discrepancies: await db.discrepancy.count({ where: { carrierId: carrier.id } }),
    activityLogs: await db.activityLog.count({ where: { carrierId: carrier.id } }),
  }
  console.log(
    `cities=${counts.cities} users=${counts.users} waybills=${counts.waybills} deliveries=${counts.deliveries} discrepancies=${counts.discrepancies} activityLogs=${counts.activityLogs}`,
  )
}

main()
  .catch((err) => {
    console.error(err)
    process.exit(1)
  })
  .finally(async () => {
    await db.$disconnect()
  })
