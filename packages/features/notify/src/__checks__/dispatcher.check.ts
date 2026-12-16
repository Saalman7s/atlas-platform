import assert from 'node:assert/strict'
import { dispatchNotification, normalizePreferences } from '../index'
import type { ChannelAdapter, NotifyChannel } from '../types'

async function main() {
  const calls: Array<{ channel: NotifyChannel; userId: string }> = []
  const adapter = (channel: NotifyChannel): ChannelAdapter => ({
    channel,
    async send(_event, recipient) {
      calls.push({ channel, userId: recipient.userId })
      return { ok: true }
    },
  })
  const adapters = (['inapp', 'sms', 'bale', 'ita', 'rubika'] as NotifyChannel[]).map(adapter)

  const results = await dispatchNotification({
    event: { type: 'attendance', title: 'حضور', body: 'جلسه ثبت شد', actorId: 'u1' },
    recipients: [{ userId: 'u2', phone: '09120000000' }],
    loadPreferences: async () => ({ attendance: ['inapp', 'sms'] }),
    adapters,
  })

  assert.deepEqual(
    calls.map((c) => c.channel),
    ['inapp', 'sms'],
  )
  assert.equal(results.length, 2)
  assert.ok(!calls.some((c) => (['bale', 'ita', 'rubika'] as NotifyChannel[]).includes(c.channel)))

  calls.length = 0
  await dispatchNotification({
    event: { type: 'message', title: 'پیام', body: 'سلام', actorId: 'u1' },
    recipients: [{ userId: 'u2' }],
    loadPreferences: async () => null,
    adapters,
  })
  assert.deepEqual(
    calls.map((c) => c.channel),
    ['inapp'],
  )

  const normalized = normalizePreferences({ attendance: ['bale', 'unknown'] })
  assert.deepEqual(normalized.attendance, ['bale'])
  assert.deepEqual(normalized.message, ['inapp'])

  console.log('NOTIFY_DISPATCHER_OK')
}

void main()
