// lib/meetings/__checks__/live.check.ts — SMO-M49 card ۴'s acceptance
// check. Runs directly against this card's own `lib/meetings/**` modules
// (no HTTP, no running dev server — same posture as
// `lib/ai/__checks__/chat-authz.check.ts`) with TWO fake local HTTP
// servers standing in for the services this card never owns the real
// thing of:
//   - a fake transcriber implementing `services/transcriber`'s `/live`
//     contract (`live-client.ts`'s own doc comment: `POST /live`,
//     `POST /live/:id/chunk?seq=N`, `DELETE /live/:id`)
//   - a fake ai-hub gateway implementing `hub-client.ts`'s `POST /v1/
//     generate` (estimateOnly route resolution) and `POST /v1/chat` (SSE)
// `SMART_ORG_TRANSCRIBER_URL`/`_TOKEN` and `AI_HUB_BASE_URL` are
// overridden in-process to point at these for the duration of the run —
// both `lib/meetings/config.ts` and `lib/ai/hub-client.ts` read
// `process.env` fresh on every call, so no app code needs to know.
//
// Run (dev Postgres, from `apps/smart-org`):
//   set -a; . .env.local; set +a; node_modules/.bin/tsx lib/meetings/__checks__/live.check.ts
//
// Creates its own workspace/users/memberships/meetings and DELETES all of
// them in a `finally` block — nothing from this check is left behind,
// unlike `lib/ai/__checks__/fixtures.ts`'s intentionally-reusable `card09-*`
// rows (this card's instructions ask for cleanup explicitly).
import http from 'node:http'
import type { AddressInfo } from 'node:net'
import { db, AiRoute, MeetingAudioSource, MeetingKind, MeetingStatus, WorkspaceRole } from '@/lib/db'
import { encryptTenantToken } from '@/lib/ai/crypto'
import { getMeetingAccess, type MeetingAccessUser } from '../access'
import { createMeeting, listVisibleMeetings, markMeetingUploaded } from '../meetings'
import { storeLiveChunk } from '../live-chunk'
import { closeSession, __testing as liveSessionTesting } from '../live-session'
import { __testing as liveAssistTesting, resetCadence } from '../live-assist'
import { createMyNote, updateSuggestionState } from '../suggestions'

const SLUG = 'smo-m49-card4-check'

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

async function drain(req: http.IncomingMessage): Promise<Buffer> {
  const chunks: Buffer[] = []
  for await (const chunk of req) chunks.push(chunk as Buffer)
  return Buffer.concat(chunks)
}

function sendJson(res: http.ServerResponse, status: number, body: unknown) {
  res.writeHead(status, { 'content-type': 'application/json' })
  res.end(JSON.stringify(body))
}

// ── fake transcriber (`/live` contract) ─────────────────────────────────

const transcriber = {
  liveSessionId: null as string | null,
  chunkCalls: 0,
  seqCounter: 0,
  sessionStarts: 0,
}

function startFakeTranscriber(): Promise<{ server: http.Server; url: string }> {
  const server = http.createServer((req, res) => {
    void (async () => {
      const url = new URL(req.url ?? '/', 'http://localhost')
      if (req.method === 'POST' && url.pathname === '/live') {
        await readJson(req)
        transcriber.liveSessionId = `fake-session-${++transcriber.seqCounter}`
        transcriber.sessionStarts += 1
        sendJson(res, 200, { sessionId: transcriber.liveSessionId, model: 'fa-turbo-fake' })
        return
      }
      const chunkMatch = url.pathname.match(/^\/live\/([^/]+)\/chunk$/)
      if (req.method === 'POST' && chunkMatch) {
        const sessionId = decodeURIComponent(chunkMatch[1])
        await drain(req)
        if (sessionId !== transcriber.liveSessionId) {
          sendJson(res, 404, { error: 'session_not_found', message: 'fake: unknown session' })
          return
        }
        const seq = Number(url.searchParams.get('seq') ?? '0')
        transcriber.chunkCalls += 1
        sendJson(res, 200, {
          segments: [{ startMs: seq * 1000, endMs: seq * 1000 + 900, text: `متن آزمایشی تکه ${seq}` }],
          processingMs: 5,
          lagMs: 0,
        })
        return
      }
      const deleteMatch = url.pathname.match(/^\/live\/([^/]+)$/)
      if (req.method === 'DELETE' && deleteMatch) {
        const sessionId = decodeURIComponent(deleteMatch[1])
        if (transcriber.liveSessionId === sessionId) transcriber.liveSessionId = null
        sendJson(res, 200, { ok: true, sessionId })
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

// ── fake ai-hub gateway (`/v1/generate`, `/v1/chat`) ─────────────────────

const hub = {
  chatCalls: 0,
  lastChatRoute: null as string | null,
  lastGenerateRoute: null as string | null,
}

const FAKE_ASSIST_ANSWER = {
  questions: ['سؤال آزمایشی از دستیار جعلی'],
  notes: ['نکته‌ی آزمایشی از دستیار جعلی'],
  terms: [] as { term: string; detail: string }[],
  summary: 'خلاصه‌ی آزمایشی',
}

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
        res.write(`data: ${JSON.stringify({ type: 'text_delta', text: JSON.stringify(FAKE_ASSIST_ANSWER) })}\n\n`)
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

// ── fixtures ──────────────────────────────────────────────────────────

async function upsertUser(mobile: string, fullName: string) {
  return db.user.upsert({
    where: { mobile },
    update: {},
    create: { mobile, fullName, passwordHash: 'x', isActive: true },
  })
}

async function waitUntil(condition: () => boolean, timeoutMs: number, label: string): Promise<void> {
  const start = Date.now()
  while (!condition()) {
    if (Date.now() - start > timeoutMs) {
      check(`${label} (timed out after ${timeoutMs}ms)`, false)
      return
    }
    await new Promise((r) => setTimeout(r, 50))
  }
}

async function main() {
  const workspace = await db.workspace.upsert({
    where: { slug: SLUG },
    update: {},
    create: { slug: SLUG, name: 'کارت ۴ — بررسی جلسات' },
  })
  const creatorUser = await upsertUser('09130040001', 'کارت ۴ — دبیر/سازنده')
  const attendeeUser = await upsertUser('09130040002', 'کارت ۴ — حاضر عضو')
  const outsiderUser = await upsertUser('09130040003', 'کارت ۴ — غیرحاضر')

  const creator = await db.membership.upsert({
    where: { userId_workspaceId: { userId: creatorUser.id, workspaceId: workspace.id } },
    update: { role: WorkspaceRole.MEMBER },
    create: { userId: creatorUser.id, workspaceId: workspace.id, role: WorkspaceRole.MEMBER },
  })
  const attendee = await db.membership.upsert({
    where: { userId_workspaceId: { userId: attendeeUser.id, workspaceId: workspace.id } },
    update: { role: WorkspaceRole.MEMBER },
    create: { userId: attendeeUser.id, workspaceId: workspace.id, role: WorkspaceRole.MEMBER },
  })
  const outsider = await db.membership.upsert({
    where: { userId_workspaceId: { userId: outsiderUser.id, workspaceId: workspace.id } },
    update: { role: WorkspaceRole.MEMBER },
    create: { userId: outsiderUser.id, workspaceId: workspace.id, role: WorkspaceRole.MEMBER },
  })

  await db.workspaceAiTenantLink.upsert({
    where: { workspaceId: workspace.id },
    update: { apiTokenEnc: encryptTenantToken('fake-hub-token') },
    create: { workspaceId: workspace.id, aiTenantId: `${SLUG}-tenant`, apiTokenEnc: encryptTenantToken('fake-hub-token') },
  })

  const createdMeetingIds: string[] = []

  try {
    const fakeTranscriber = await startFakeTranscriber()
    const fakeHub = await startFakeHub()
    process.env.SMART_ORG_TRANSCRIBER_URL = fakeTranscriber.url
    process.env.SMART_ORG_TRANSCRIBER_TOKEN = 'fake-transcriber-token'
    process.env.AI_HUB_BASE_URL = fakeHub.url

    try {
      // ── consent gate ──────────────────────────────────────────────
      const noConsent = await createMeeting({
        workspaceId: workspace.id,
        createdByMembershipId: creator.id,
        kind: MeetingKind.MEETING,
        title: 'جلسه‌ی بی‌رضایت',
        audioSource: MeetingAudioSource.MIC,
        confidential: false,
        consent: false,
        attendees: [{ membershipId: attendee.id }],
      })
      check(
        'no consent ⇒ consent_required (route maps this to 400)',
        !noConsent.ok && noConsent.error === 'consent_required',
        noConsent,
      )

      // ── a cross-workspace attendee is rejected ───────────────────
      const badAttendee = await createMeeting({
        workspaceId: workspace.id,
        createdByMembershipId: creator.id,
        kind: MeetingKind.MEETING,
        title: 'جلسه‌ی حاضر نامعتبر',
        audioSource: MeetingAudioSource.MIC,
        confidential: false,
        consent: true,
        attendees: [{ membershipId: 'this-membership-does-not-exist' }],
      })
      check('attendee not a membership of this workspace ⇒ bad_request', !badAttendee.ok && badAttendee.error === 'bad_request')

      // ── meeting A: creation + access + chunk ordering/idempotency ─
      const createdA = await createMeeting({
        workspaceId: workspace.id,
        createdByMembershipId: creator.id,
        kind: MeetingKind.MEETING,
        title: 'جلسه‌ی آزمایشی کارت ۴',
        audioSource: MeetingAudioSource.MIC,
        confidential: false,
        consent: true,
        attendees: [{ membershipId: attendee.id }, { externalName: 'مهمان بیرونی' }],
      })
      check('meeting A created', createdA.ok, createdA)
      if (!createdA.ok) return
      const meetingA = createdA.meeting
      createdMeetingIds.push(meetingA.id)
      check('meeting A starts LIVE', meetingA.status === MeetingStatus.LIVE, meetingA.status)
      check('meeting A got a real audioPrefix', meetingA.audioPrefix === `smart-org-meetings/${meetingA.id}/`)
      check('meeting A has 2 attendees (member + external)', meetingA.attendees.length === 2, meetingA.attendees)

      const attendeeAccessUser: MeetingAccessUser = {
        id: attendeeUser.id,
        workspaceId: workspace.id,
        membershipId: attendee.id,
        role: WorkspaceRole.MEMBER,
      }
      const outsiderAccessUser: MeetingAccessUser = {
        id: outsiderUser.id,
        workspaceId: workspace.id,
        membershipId: outsider.id,
        role: WorkspaceRole.MEMBER,
      }
      const attendeeAccess = await getMeetingAccess(meetingA.id, attendeeAccessUser)
      check('attendee is granted access', attendeeAccess.kind === 'granted', attendeeAccess.kind)
      const outsiderAccess = await getMeetingAccess(meetingA.id, outsiderAccessUser)
      check('non-attendee ⇒ not_found (route maps this to 404)', outsiderAccess.kind === 'not_found', outsiderAccess.kind)

      const attendeeVisible = await listVisibleMeetings(attendeeAccessUser)
      check('attendee sees meeting A in their list', attendeeVisible.some((m) => m.id === meetingA.id))
      const outsiderVisible = await listVisibleMeetings(outsiderAccessUser)
      check('outsider does not see meeting A in their list', !outsiderVisible.some((m) => m.id === meetingA.id))

      const pcmChunk = Buffer.alloc(3200, 0) // 100ms of silence @16kHz s16le mono — content is irrelevant to the fake service
      for (let seq = 0; seq < 6; seq += 1) {
        await storeLiveChunk(meetingA, seq, pcmChunk)
      }
      const storedSegments = await db.meetingLiveSegment.findMany({ where: { meetingId: meetingA.id }, orderBy: { seq: 'asc' } })
      check('6 chunks ⇒ 6 ordered segments', storedSegments.length === 6, storedSegments.length)
      check(
        'segments are in seq order',
        storedSegments.every((s, i) => s.seq === i),
        storedSegments.map((s) => s.seq),
      )
      check('transcriber was called exactly 6 times so far', transcriber.chunkCalls === 6, transcriber.chunkCalls)

      const duplicateResult = await storeLiveChunk(meetingA, 3, pcmChunk)
      check('duplicate chunk (seq 3 resent) is idempotent — same segment returned', duplicateResult.segments.length === 1)
      check('duplicate chunk did NOT call the transcriber again', transcriber.chunkCalls === 6, transcriber.chunkCalls)
      const afterDuplicate = await db.meetingLiveSegment.findMany({ where: { meetingId: meetingA.id } })
      check('duplicate chunk did not create a new row', afterDuplicate.length === 6, afterDuplicate.length)

      // ── suggestions.ts: MY_NOTE + state PATCH ─────────────────────
      const noteResult = await createMyNote(meetingA.id, { text: 'یادداشت من در جلسه', atMs: 1500 })
      check('MY_NOTE created with state USED', noteResult.ok && noteResult.value.state === 'USED', noteResult)
      if (noteResult.ok) {
        const dismissed = await updateSuggestionState(meetingA.id, noteResult.value.id, 'DISMISSED')
        check('MY_NOTE state ⇒ DISMISSED', dismissed.ok && dismissed.value.state === 'DISMISSED', dismissed)
      }
      const missingPatch = await updateSuggestionState(meetingA.id, 'no-such-suggestion-id', 'USED')
      check('PATCH on an unknown suggestion id ⇒ not_found', !missingPatch.ok && missingPatch.error === 'not_found')

      // ── live/stop lifecycle ────────────────────────────────────────
      await closeSession(meetingA.id)
      resetCadence(meetingA.id)
      const stoppedA = await markMeetingUploaded(meetingA.id)
      check('live/stop ⇒ status UPLOADED', stoppedA.status === MeetingStatus.UPLOADED, stoppedA.status)

      // ── meeting B: assist fires once after exactly 3 chunks, route 2 ─
      const createdB = await createMeeting({
        workspaceId: workspace.id,
        createdByMembershipId: creator.id,
        kind: MeetingKind.MEETING,
        title: 'جلسه‌ی آزمایشی — دستیار زنده',
        audioSource: MeetingAudioSource.MIC,
        confidential: false,
        consent: true,
        attendees: [{ membershipId: attendee.id }],
      })
      check('meeting B created', createdB.ok, createdB)
      if (!createdB.ok) return
      const meetingB = createdB.meeting
      createdMeetingIds.push(meetingB.id)

      const hubCallsBeforeB = hub.chatCalls
      for (let seq = 0; seq < 3; seq += 1) {
        await storeLiveChunk(meetingB, seq, pcmChunk)
      }
      await waitUntil(() => !liveAssistTesting.inFlight.has(meetingB.id) && hub.chatCalls > hubCallsBeforeB, 5000, 'meeting B assist run')
      check('assist fired exactly once after 3 chunks', hub.chatCalls - hubCallsBeforeB === 1, hub.chatCalls - hubCallsBeforeB)
      check('non-confidential meeting resolved to ANTHROPIC_API (no requested route)', hub.lastChatRoute === AiRoute.ANTHROPIC_API, hub.lastChatRoute)

      const meetingBAfter = await db.meeting.findUnique({ where: { id: meetingB.id } })
      const suggestionsB = await db.meetingSuggestion.findMany({ where: { meetingId: meetingB.id } })
      check('meeting B has the QUESTION/NOTE suggestions from the fake answer', suggestionsB.length === 2, suggestionsB.length)
      check('meeting B llmRoute recorded as ANTHROPIC_API', meetingBAfter?.llmRoute === AiRoute.ANTHROPIC_API, meetingBAfter?.llmRoute)

      // ── meeting C: confidential ⇒ OLLAMA, never the default route ──
      const createdC = await createMeeting({
        workspaceId: workspace.id,
        createdByMembershipId: creator.id,
        kind: MeetingKind.MEETING,
        title: 'جلسه‌ی محرمانه',
        audioSource: MeetingAudioSource.MIC,
        confidential: true,
        consent: true,
        attendees: [{ membershipId: attendee.id }],
      })
      check('meeting C (confidential) created', createdC.ok, createdC)
      if (!createdC.ok) return
      const meetingC = createdC.meeting
      createdMeetingIds.push(meetingC.id)

      const hubCallsBeforeC = hub.chatCalls
      for (let seq = 0; seq < 3; seq += 1) {
        await storeLiveChunk(meetingC, seq, pcmChunk)
      }
      await waitUntil(() => !liveAssistTesting.inFlight.has(meetingC.id) && hub.chatCalls > hubCallsBeforeC, 5000, 'meeting C assist run')
      check('confidential meeting requested OLLAMA on /v1/generate', hub.lastGenerateRoute === AiRoute.OLLAMA, hub.lastGenerateRoute)
      check('confidential meeting called /v1/chat with OLLAMA', hub.lastChatRoute === AiRoute.OLLAMA, hub.lastChatRoute)
      const meetingCAfter = await db.meeting.findUnique({ where: { id: meetingC.id } })
      check('confidential meeting llmRoute recorded as OLLAMA', meetingCAfter?.llmRoute === AiRoute.OLLAMA, meetingCAfter?.llmRoute)

      // ── transparent reopen: meeting B's tracked session is now stale
      // (the fake transcriber's "current" session moved on to meeting C's,
      // exactly like the real service after its own idle-close) — one more
      // chunk for B must self-heal via a fresh `POST /live`, not error out.
      const sessionStartsBeforeReopen = transcriber.sessionStarts
      const reopenResult = await storeLiveChunk(meetingB, 3, pcmChunk)
      check('a stale tracked session reopens transparently', reopenResult.segments.length === 1, reopenResult)
      check('reopen called POST /live again', transcriber.sessionStarts === sessionStartsBeforeReopen + 1, transcriber.sessionStarts)
    } finally {
      for (const id of createdMeetingIds) {
        await closeSession(id).catch(() => {})
      }
      fakeTranscriber.server.close()
      fakeHub.server.close()
    }
  } finally {
    // tidy up the module-level live-session map for the meetings this run
    // tracked, then delete every row this check created.
    for (const id of createdMeetingIds) {
      liveSessionTesting.sessions.delete(id)
      resetCadence(id)
    }
    if (createdMeetingIds.length > 0) {
      await db.meeting.deleteMany({ where: { id: { in: createdMeetingIds } } })
    }
    await db.workspaceAiTenantLink.deleteMany({ where: { workspaceId: workspace.id } })
    await db.membership.deleteMany({ where: { workspaceId: workspace.id } })
    await db.user.deleteMany({ where: { id: { in: [creatorUser.id, attendeeUser.id, outsiderUser.id] } } })
    await db.workspace.delete({ where: { id: workspace.id } })
  }

  await db.$disconnect()
  if (failed) {
    console.error('\nlive.check.ts: at least one case FAILED')
    process.exit(1)
  }
  console.log('\nlive.check.ts: all cases PASS')
}

main().catch(async (err) => {
  console.error(err)
  await db.$disconnect()
  process.exit(1)
})
