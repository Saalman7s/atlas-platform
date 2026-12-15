import { randomUUID } from 'node:crypto'
import { NextRequest } from 'next/server'
import { getServerSession } from 'next-auth'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { GET as inbox, POST as startConversation } from '@/app/api/messages/route'
import { GET as conversationDetails, POST as reply } from '@/app/api/messages/[id]/route'
import { db } from '@/lib/db'

vi.mock('next-auth', async (importOriginal) => {
  const actual = await importOriginal<typeof import('next-auth')>()
  return { ...actual, getServerSession: vi.fn() }
})

let userAId: string
let userBId: string
const createdUsers: string[] = []

async function createUser() {
  const username = `message-test-${randomUUID()}`
  const user = await db.user.create({ data: { username, email: `${username}@example.com`, password: '!' } })
  createdUsers.push(user.id)
  return user.id
}

const sessionFor = (id: string) => ({
  expires: new Date(Date.now() + 60_000).toISOString(),
  user: { id, name: 'Test', email: 'test@example.com', role: 'OPERATOR' as const },
})
const request = (path: string, body: object) => new NextRequest(`http://localhost/api/messages${path}`, {
  method: 'POST',
  body: JSON.stringify(body),
})

beforeEach(async () => {
  vi.mocked(getServerSession).mockReset()
  userAId = await createUser()
  userBId = await createUser()
})

afterEach(async () => {
  await db.user.deleteMany({ where: { id: { in: createdUsers.splice(0) } } })
})

describe('ارسال پیام خصوصی', () => {
  it('ارسال هم‌زمان در هر دو جهت را در یک گفت‌وگو ثبت می‌کند', async () => {
    vi.mocked(getServerSession).mockResolvedValueOnce(sessionFor(userAId)).mockResolvedValueOnce(sessionFor(userBId))

    const results = await Promise.all([
      startConversation(request('', { toUserId: userBId, content: 'سلام' })),
      startConversation(request('', { toUserId: userAId, content: 'درود' })),
    ])

    expect(results.map(({ status }) => status)).toEqual([201, 201])
    const [first, second] = await Promise.all(results.map((result) => result.json()))
    expect(first.conversationId).toBe(second.conversationId)
    const conversation = await db.conversation.findUniqueOrThrow({
      where: { id: first.conversationId },
      include: { messages: { orderBy: { createdAt: 'desc' } } },
    })
    expect(conversation.messages).toHaveLength(2)
    expect(conversation.lastMessageAt).toEqual(conversation.messages[0]?.createdAt)
  })

  it('گفت‌وگوی موجود را با ترتیب قدیمی شناسه‌ها حفظ می‌کند', async () => {
    const [lower, higher] = [userAId, userBId].sort()
    const conversation = await db.conversation.create({ data: { userAId: higher, userBId: lower } })
    vi.mocked(getServerSession).mockResolvedValue(sessionFor(lower))

    const result = await startConversation(request('', { toUserId: higher, content: '  پیام  ' }))

    expect(result.status).toBe(201)
    expect(await result.json()).toMatchObject({ conversationId: conversation.id, message: { body: 'پیام' } })
  })

  it('مسدودسازی گیرنده در شروع و ادامهٔ گفت‌وگو اعمال می‌شود', async () => {
    await db.block.create({ data: { blockerId: userBId, blockedId: userAId } })
    const conversation = await db.conversation.create({ data: { userAId, userBId } })
    vi.mocked(getServerSession).mockResolvedValue(sessionFor(userAId))

    expect((await startConversation(request('', { toUserId: userBId, content: 'سلام' }))).status).toBe(403)
    expect((await reply(request(`/${conversation.id}`, { content: 'سلام' }), {
      params: Promise.resolve({ id: conversation.id }),
    })).status).toBe(403)
    expect(await db.message.count({ where: { conversationId: conversation.id } })).toBe(0)
  })
})

it('شمار خوانده‌نشده و متن فقط برای شرکت‌کننده نمایش داده می‌شود', async () => {
  const outsider = await createUser()
  vi.mocked(getServerSession).mockResolvedValue(sessionFor(userAId))
  const sent = await startConversation(request('', { toUserId: userBId, content: 'متن ساختگی محرمانه' }))
  expect(sent.status).toBe(201)
  const { conversationId } = await sent.json()
  const summary = new NextRequest('http://localhost/api/messages?summary=unread')
  const detail = new NextRequest('http://localhost/api/messages/' + conversationId)
  const context = { params: Promise.resolve({ id: conversationId }) }
  expect(await (await inbox(summary)).json()).toEqual({ unreadCount: 0 })
  vi.mocked(getServerSession).mockResolvedValue(sessionFor(outsider))
  expect(await (await inbox(summary)).json()).toEqual({ unreadCount: 0 })
  expect((await conversationDetails(detail, context)).status).toBe(404)
  vi.mocked(getServerSession).mockResolvedValue(sessionFor(userBId))
  expect(await (await inbox(summary)).json()).toEqual({ unreadCount: 1 })
  const read = await conversationDetails(detail, context)
  expect((await read.json()).messages).toEqual([expect.objectContaining({ body: 'متن ساختگی محرمانه', mine: false })])
  expect(await (await inbox(summary)).json()).toEqual({ unreadCount: 0 })
})
