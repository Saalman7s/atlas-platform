// lib/meetings/__checks__/extract.check.ts — SMO-M49 card 7's acceptance
// check. Same posture as card ۴'s own `live.check.ts`: runs directly
// against `lib/meetings/**` (no HTTP, no running dev server) against the
// REAL dev Postgres and REAL dev MinIO (both always-on per this repo's own
// rule — nothing here starts/stops either), with ONE fake local HTTP
// server standing in for the one service this card never owns the real
// thing of: the ai-hub gateway (`hub-client.ts`'s `POST /v1/generate`
// estimateOnly route resolution, and `POST /v1/chat` SSE). `AI_HUB_BASE_URL`
// is overridden in-process for the duration of the run, same trick
// `live.check.ts` already uses.
//
// `lib/meetings/transcript-job.ts` (card 6) is still this card's own stub
// at the time this check was written (see that file's header) — this
// check drives its `TRANSCRIBING` branch via the stub's `__testing.jobs`
// map directly, documented there as the intended hook for exactly this.
// If card 6 replaces that file with a real queue, this check's "job not
// done ⇒ status unchanged" case needs an equivalent hook or a rewrite.
//
// Run (dev Postgres + dev MinIO, from `apps/smart-org`):
//   set -a; . .env.local; set +a; node_modules/.bin/tsx lib/meetings/__checks__/extract.check.ts
//
// Creates its own workspace/users/memberships/meetings and DELETES all of
// them (+ the MinIO objects it wrote) in a `finally` block.
import http from 'node:http'
import type { AddressInfo } from 'node:net'
import { S3Service } from '@atlas/s3'
import {
  db,
  AiRoute,
  MeetingAudioSource,
  MeetingItemKind,
  MeetingKind,
  MeetingStatus,
  MeetingSuggestionKind,
  WorkspaceRole,
} from '@/lib/db'
import { encryptTenantToken } from '@/lib/ai/crypto'
import { createMeeting } from '../meetings'
import { advanceMeeting } from '../pipeline'
import { __testing as jobTesting } from '../transcript-job'

const SLUG = 'smo-m49-card7-check'
const MEETINGS_BUCKET = process.env.SMART_ORG_MEETINGS_BUCKET || 'smart-org-meetings'

let failed = false
function check(label: string, condition: boolean, detail?: unknown) {
  if (condition) {
    console.log(`PASS — ${label}`)
  } else {
    failed = true
    console.log(`FAIL — ${label}${detail !== undefined ? ` (${JSON.stringify(detail)})` : ''}`)
  }
}

async function readJson(req: http.IncomingMessage): Promise<Record<string, unknown>> {
  const chunks: Buffer[] = []
  for await (const chunk of req) chunks.push(chunk as Buffer)
  const raw = Buffer.concat(chunks).toString('utf8')
  if (!raw) return {}
  try {
    return JSON.parse(raw) as Record<string, unknown>
  } catch {
    return {}
  }
}

function sendJson(res: http.ServerResponse, status: number, body: unknown) {
  res.writeHead(status, { 'content-type': 'application/json' })
  res.end(JSON.stringify(body))
}

// ── fake ai-hub gateway ──────────────────────────────────────────────────
const hub = {
  chatCalls: 0,
  lastChatRoute: null as string | null,
  lastGenerateRoute: null as string | null,
}
// Set by the test right before each `advanceMeeting()` call — every mode
// needs a differently-shaped answer, so (unlike `live.check.ts`, which has
// one constant answer for every case) this is mutable, read fresh per
// `/v1/chat` call. Calls run strictly sequentially in this script, so
// there is no race on it.
let currentAnswer: unknown = {}

function startFakeHub(): Promise<{ server: http.Server; url: string }> {
  const server = http.createServer((req, res) => {
    void (async () => {
      const url = new URL(req.url ?? '/', 'http://localhost')
      const body = await readJson(req)
      if (req.method === 'POST' && url.pathname === '/v1/generate') {
        const route = typeof body.route === 'string' ? body.route : AiRoute.ANTHROPIC_API
        hub.lastGenerateRoute = route
        sendJson(res, 200, { route, usage: { model: route === AiRoute.OLLAMA ? 'ollama-fake' : 'claude-fake' } })
        return
      }
      if (req.method === 'POST' && url.pathname === '/v1/chat') {
        const route = typeof body.route === 'string' ? body.route : AiRoute.ANTHROPIC_API
        hub.lastChatRoute = route
        hub.chatCalls += 1
        res.writeHead(200, { 'content-type': 'text/event-stream' })
        res.write(`data: ${JSON.stringify({ type: 'text_delta', text: JSON.stringify(currentAnswer) })}\n\n`)
        res.write(`data: ${JSON.stringify({ type: 'done' })}\n\n`)
        res.end()
        return
      }
      sendJson(res, 404, { error: 'not_found' })
    })()
  })
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address() as AddressInfo
      resolve({ server, url: `http://127.0.0.1:${port}` })
    })
  })
}

// ── MinIO fixtures: one transcript.json per meeting ─────────────────────
function s3(): S3Service {
  return new S3Service({
    endPoint: process.env.SMART_ORG_S3_ENDPOINT || 'localhost',
    port: process.env.SMART_ORG_S3_PORT ? Number(process.env.SMART_ORG_S3_PORT) : 9000,
    useSSL: process.env.SMART_ORG_S3_USE_SSL === 'true',
    accessKey: process.env.SMART_ORG_S3_ACCESS_KEY || 'minioadmin',
    secretKey: process.env.SMART_ORG_S3_SECRET_KEY || 'minioadmin',
  })
}

interface FixtureSegment {
  startMs: number
  endMs: number
  text: string
}

async function putTranscript(meetingId: string, segments: FixtureSegment[]): Promise<string> {
  const key = `${meetingId}/transcript.json`
  await s3().upload({
    bucket: MEETINGS_BUCKET,
    fileName: key,
    file: Buffer.from(JSON.stringify({ segments })),
    contentType: 'application/json',
  })
  return key
}

// ── fixtures ──────────────────────────────────────────────────────────
async function upsertUser(mobile: string, fullName: string) {
  return db.user.upsert({
    where: { mobile },
    update: { fullName },
    create: { mobile, fullName, passwordHash: 'x', isActive: true },
  })
}

async function markTranscribing(meetingId: string): Promise<void> {
  await db.meeting.update({ where: { id: meetingId }, data: { status: MeetingStatus.TRANSCRIBING } })
}

async function main() {
  const workspace = await db.workspace.upsert({
    where: { slug: SLUG },
    update: {},
    create: { slug: SLUG, name: 'کارت ۷ — بررسی استخراج' },
  })
  const secretaryUser = await upsertUser('09130070001', 'کارت ۷ — دبیر')
  const aliUser = await upsertUser('09130070002', 'علی رضایی')

  const secretary = await db.membership.upsert({
    where: { userId_workspaceId: { userId: secretaryUser.id, workspaceId: workspace.id } },
    update: { role: WorkspaceRole.MEMBER, isActive: true },
    create: { userId: secretaryUser.id, workspaceId: workspace.id, role: WorkspaceRole.MEMBER },
  })
  await db.membership.upsert({
    where: { userId_workspaceId: { userId: aliUser.id, workspaceId: workspace.id } },
    update: { role: WorkspaceRole.MEMBER, isActive: true },
    create: { userId: aliUser.id, workspaceId: workspace.id, role: WorkspaceRole.MEMBER },
  })

  await db.workspaceAiTenantLink.upsert({
    where: { workspaceId: workspace.id },
    update: { apiTokenEnc: encryptTenantToken('fake-hub-token') },
    create: { workspaceId: workspace.id, aiTenantId: `${SLUG}-tenant`, apiTokenEnc: encryptTenantToken('fake-hub-token') },
  })

  const createdMeetingIds: string[] = []
  const putKeys: string[] = []

  try {
    const fakeHub = await startFakeHub()
    process.env.AI_HUB_BASE_URL = fakeHub.url
    // Real dev MinIO (always-on, per this repo's own rule) — `.env.local`
    // has no `SMART_ORG_S3_*` yet (card 6/19's own gap, not this card's to
    // fix), so this check sets them in-process, same trick `live.check.ts`
    // already uses for `SMART_ORG_TRANSCRIBER_URL`. Matches
    // `docker-compose.dev.yml`'s `minio` service port mapping + root creds.
    process.env.SMART_ORG_S3_ENDPOINT = process.env.SMART_ORG_S3_ENDPOINT || 'localhost'
    process.env.SMART_ORG_S3_PORT = process.env.SMART_ORG_S3_PORT || '9000'
    process.env.SMART_ORG_S3_USE_SSL = process.env.SMART_ORG_S3_USE_SSL || 'false'
    process.env.SMART_ORG_S3_ACCESS_KEY = process.env.SMART_ORG_S3_ACCESS_KEY || 'minioadmin'
    process.env.SMART_ORG_S3_SECRET_KEY = process.env.SMART_ORG_S3_SECRET_KEY || 'minioadmin'

    try {
      // ── meeting A (MEETING, non-confidential): 3 raw items, 1 quote
      // fabricated ⇒ 2 stored, with assignee fuzzy-mapped + quoteTs ──
      const createdA = await createMeeting({
        workspaceId: workspace.id,
        createdByMembershipId: secretary.id,
        kind: MeetingKind.MEETING,
        title: 'جلسه‌ی آزمایشی کارت ۷',
        audioSource: MeetingAudioSource.MIC,
        confidential: false,
        consent: true,
        attendees: [],
      })
      check('meeting A created', createdA.ok, createdA)
      if (!createdA.ok) return
      const meetingA = createdA.meeting
      createdMeetingIds.push(meetingA.id)
      await markTranscribing(meetingA.id)

      const segmentsA: FixtureSegment[] = [
        { startMs: 0, endMs: 5000, text: 'سلام بچه‌ها جلسه را شروع می‌کنیم تصمیم گرفتیم که سرور جدید را همین هفته بخریم' },
        { startMs: 5000, endMs: 12000, text: 'علی باید تا آخر هفته گزارش فروش را آماده کند و برای مدیر بفرستد' },
        { startMs: 12000, endMs: 18000, text: 'کسی سؤالی در مورد بودجه سال بعد نپرسید' },
      ]
      const keyA = await putTranscript(meetingA.id, segmentsA)
      putKeys.push(keyA)
      jobTesting.jobs.set(meetingA.id, { jobId: 'fake-a', state: 'done', transcriptKey: keyA })

      currentAnswer = {
        summary: 'جلسه در مورد خرید سرور و گزارش فروش بود.',
        decisions: [
          { text: 'خرید سرور جدید', quote: 'تصمیم گرفتیم که سرور جدید را همین هفته بخریم', quoteTsSec: 0 },
        ],
        tasks: [
          {
            text: 'آماده کردن گزارش فروش',
            assigneeName: 'علی',
            targetValue: null,
            unit: null,
            dueDate: '۱۰ آبان',
            expectedOutput: null,
            quote: 'علی باید تا آخر هفته گزارش فروش را آماده کند',
            quoteTsSec: 5,
          },
        ],
        openQuestions: [
          {
            text: 'سؤالی که اصلاً گفته نشده',
            quote: 'این جمله کاملاً ساختگی است و در متن جلسه وجود ندارد به هیچ شکلی',
            quoteTsSec: 12,
          },
        ],
      }

      const hubCallsBeforeA = hub.chatCalls
      const advancedA = await advanceMeeting(meetingA.id)
      check('meeting A advance ⇒ REVIEW', advancedA?.status === MeetingStatus.REVIEW, advancedA)
      check('meeting A called the gateway exactly once (single ~20min chunk)', hub.chatCalls - hubCallsBeforeA === 1, hub.chatCalls)
      check('non-confidential meeting A resolved to ANTHROPIC_API', hub.lastChatRoute === AiRoute.ANTHROPIC_API, hub.lastChatRoute)

      const itemsA = await db.meetingItem.findMany({ where: { meetingId: meetingA.id } })
      check('meeting A: 3-item answer, 1 fabricated quote ⇒ 2 items stored', itemsA.length === 2, itemsA.map((i) => i.kind))
      check('meeting A: no QUESTION item survived (its quote was fabricated)', !itemsA.some((i) => i.kind === MeetingItemKind.QUESTION), itemsA)
      const decisionA = itemsA.find((i) => i.kind === MeetingItemKind.DECISION)
      check('meeting A: decision has quoteTs computed from quoteTsSec*1000', decisionA?.quoteTs === 0, decisionA)
      const taskA = itemsA.find((i) => i.kind === MeetingItemKind.TASK)
      check('meeting A: task quoteTs computed correctly', taskA?.quoteTs === 5000, taskA)
      check('meeting A: task assignee fuzzy-mapped to علی رضایی membership', taskA?.assigneeMembershipId !== null, taskA)
      check('meeting A: task dueDate parsed from Jalali text (not null)', taskA?.dueDate instanceof Date, taskA?.dueDate)

      const meetingAAfter = await db.meeting.findUnique({ where: { id: meetingA.id } })
      check('meeting A: summary written', typeof meetingAAfter?.summary === 'string' && meetingAAfter.summary.length > 0, meetingAAfter?.summary)
      check('meeting A: llmRoute recorded as ANTHROPIC_API', meetingAAfter?.llmRoute === AiRoute.ANTHROPIC_API, meetingAAfter?.llmRoute)
      check('meeting A: transcriptKey copied from the job', meetingAAfter?.transcriptKey === keyA, meetingAAfter?.transcriptKey)

      // ── second advance on meeting A ⇒ no duplicates, no re-call ────
      const hubCallsBeforeSecond = hub.chatCalls
      const advancedAgain = await advanceMeeting(meetingA.id)
      check('meeting A second advance ⇒ still REVIEW (no-op)', advancedAgain?.status === MeetingStatus.REVIEW, advancedAgain)
      check('meeting A second advance did NOT call the gateway again', hub.chatCalls === hubCallsBeforeSecond, hub.chatCalls)
      const itemsAAfterSecond = await db.meetingItem.findMany({ where: { meetingId: meetingA.id } })
      check('meeting A second advance did NOT duplicate items', itemsAAfterSecond.length === 2, itemsAAfterSecond.length)

      // ── meeting B (confidential) ⇒ OLLAMA requested and recorded ───
      const createdB = await createMeeting({
        workspaceId: workspace.id,
        createdByMembershipId: secretary.id,
        kind: MeetingKind.MEETING,
        title: 'جلسه‌ی محرمانه کارت ۷',
        audioSource: MeetingAudioSource.MIC,
        confidential: true,
        consent: true,
        attendees: [],
      })
      check('meeting B (confidential) created', createdB.ok, createdB)
      if (!createdB.ok) return
      const meetingB = createdB.meeting
      createdMeetingIds.push(meetingB.id)
      await markTranscribing(meetingB.id)

      const segmentsB: FixtureSegment[] = [
        { startMs: 0, endMs: 6000, text: 'این جلسه محرمانه است و فقط درباره حقوق تیم صحبت می‌کنیم' },
      ]
      const keyB = await putTranscript(meetingB.id, segmentsB)
      putKeys.push(keyB)
      jobTesting.jobs.set(meetingB.id, { jobId: 'fake-b', state: 'done', transcriptKey: keyB })

      currentAnswer = {
        summary: 'جلسه محرمانه درباره حقوق تیم بود.',
        decisions: [{ text: 'بازبینی حقوق تیم', quote: 'این جلسه محرمانه است و فقط درباره حقوق تیم صحبت می‌کنیم', quoteTsSec: 0 }],
        tasks: [],
        openQuestions: [],
      }

      const generateBefore = hub.lastGenerateRoute
      const advancedB = await advanceMeeting(meetingB.id)
      check('meeting B advance ⇒ REVIEW', advancedB?.status === MeetingStatus.REVIEW, advancedB)
      check('meeting B requested OLLAMA on /v1/generate', hub.lastGenerateRoute === AiRoute.OLLAMA && hub.lastGenerateRoute !== generateBefore, hub.lastGenerateRoute)
      check('meeting B called /v1/chat with OLLAMA', hub.lastChatRoute === AiRoute.OLLAMA, hub.lastChatRoute)
      const meetingBAfter = await db.meeting.findUnique({ where: { id: meetingB.id } })
      check('meeting B: llmRoute recorded as OLLAMA', meetingBAfter?.llmRoute === AiRoute.OLLAMA, meetingBAfter?.llmRoute)

      // ── meeting C (CLASS_LEARN) ⇒ vocabulary stored as TERM rows ────
      const createdC = await createMeeting({
        workspaceId: workspace.id,
        createdByMembershipId: secretary.id,
        kind: MeetingKind.CLASS_LEARN,
        title: 'کلاس زبان کارت ۷',
        audioSource: MeetingAudioSource.MIC,
        confidential: false,
        consent: true,
        attendees: [],
      })
      check('meeting C (class-learn) created', createdC.ok, createdC)
      if (!createdC.ok) return
      const meetingC = createdC.meeting
      createdMeetingIds.push(meetingC.id)
      await markTranscribing(meetingC.id)

      const segmentsC: FixtureSegment[] = [
        { startMs: 0, endMs: 4000, text: 'امروز درباره واژه apple صحبت کردیم که به فارسی یعنی سیب' },
      ]
      const keyC = await putTranscript(meetingC.id, segmentsC)
      putKeys.push(keyC)
      jobTesting.jobs.set(meetingC.id, { jobId: 'fake-c', state: 'done', transcriptKey: keyC })

      currentAnswer = {
        summary: 'جزوه‌ی درس زبان درباره واژه apple.',
        keyPoints: ['apple یعنی سیب'],
        vocabulary: [{ term: 'apple', meaning: 'سیب', quote: 'امروز درباره واژه apple صحبت کردیم که به فارسی یعنی سیب', quoteTsSec: 0 }],
        unansweredQuestions: [],
      }

      const advancedC = await advanceMeeting(meetingC.id)
      check('meeting C advance ⇒ REVIEW', advancedC?.status === MeetingStatus.REVIEW, advancedC)
      const termsC = await db.meetingSuggestion.findMany({ where: { meetingId: meetingC.id, kind: MeetingSuggestionKind.TERM } })
      check('meeting C: vocabulary stored as MeetingSuggestion TERM rows', termsC.length === 1 && termsC[0].detail === 'سیب', termsC)
      const meetingCAfter = await db.meeting.findUnique({ where: { id: meetingC.id } })
      check('meeting C: summary includes the key point bullet', Boolean(meetingCAfter?.summary?.includes('apple یعنی سیب')), meetingCAfter?.summary)

      // ── meeting D: job not done ⇒ status unchanged, no gateway call ─
      const createdD = await createMeeting({
        workspaceId: workspace.id,
        createdByMembershipId: secretary.id,
        kind: MeetingKind.MEETING,
        title: 'جلسه‌ی در حال رونویسی کارت ۷',
        audioSource: MeetingAudioSource.MIC,
        confidential: false,
        consent: true,
        attendees: [],
      })
      check('meeting D created', createdD.ok, createdD)
      if (!createdD.ok) return
      const meetingD = createdD.meeting
      createdMeetingIds.push(meetingD.id)
      await markTranscribing(meetingD.id)
      jobTesting.jobs.set(meetingD.id, { jobId: 'fake-d', state: 'running' })

      const hubCallsBeforeD = hub.chatCalls
      const advancedD = await advanceMeeting(meetingD.id)
      check('meeting D: job still running ⇒ status unchanged (TRANSCRIBING)', advancedD?.status === MeetingStatus.TRANSCRIBING, advancedD)
      check('meeting D: job not done ⇒ gateway never called', hub.chatCalls === hubCallsBeforeD, hub.chatCalls)
      const meetingDAfter = await db.meeting.findUnique({ where: { id: meetingD.id } })
      check('meeting D: still TRANSCRIBING in the DB too', meetingDAfter?.status === MeetingStatus.TRANSCRIBING, meetingDAfter?.status)
    } finally {
      fakeHub.server.close()
    }
  } finally {
    for (const id of createdMeetingIds) {
      jobTesting.jobs.delete(id)
    }
    if (createdMeetingIds.length > 0) {
      await db.meetingItem.deleteMany({ where: { meetingId: { in: createdMeetingIds } } })
      await db.meetingSuggestion.deleteMany({ where: { meetingId: { in: createdMeetingIds } } })
      await db.meeting.deleteMany({ where: { id: { in: createdMeetingIds } } })
    }
    for (const key of putKeys) {
      await s3()
        .delete(MEETINGS_BUCKET, key)
        .catch(() => {})
    }
    await db.workspaceAiTenantLink.deleteMany({ where: { workspaceId: workspace.id } })
    await db.membership.deleteMany({ where: { workspaceId: workspace.id } })
    await db.user.deleteMany({ where: { id: { in: [secretaryUser.id, aliUser.id] } } })
    await db.workspace.delete({ where: { id: workspace.id } })
  }

  await db.$disconnect()
  if (failed) {
    console.error('\nextract.check.ts: at least one case FAILED')
    process.exit(1)
  }
  console.log('\nextract.check.ts: all cases PASS')
}

main().catch(async (err) => {
  console.error(err)
  await db.$disconnect()
  process.exit(1)
})
