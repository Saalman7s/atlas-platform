import { afterEach, describe, expect, it } from 'vitest'
import { notifyAccessChanged } from './access-events'

const enabled = Boolean(process.env.ACCESS_EVENTS_REDIS_URL || process.env.REDIS_HOST)

describe.skipIf(!enabled)('shared access invalidation', () => {
  const clients: Array<{ quit(): Promise<unknown> }> = []

  afterEach(async () => {
    await Promise.all(clients.splice(0).map((client) => client.quit()))
  })

  it('delivers one invalidation to two independent subscribers', async () => {
    const { default: Redis } = await import('ioredis')
    const options = process.env.ACCESS_EVENTS_REDIS_URL ?? { host: process.env.REDIS_HOST ?? '127.0.0.1', port: Number(process.env.REDIS_PORT ?? 6379) }
    const first = new Redis(options)
    const second = new Redis(options)
    clients.push(first, second)
    const channel = 'roshdaneh:governance:access'
    await Promise.all([first.subscribe(channel), second.subscribe(channel)])
    const received = (client: typeof first) => new Promise<Record<string, unknown>>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('shared invalidation timeout')), 5_000)
      client.once('message', (_channel, message) => { clearTimeout(timer); resolve(JSON.parse(message) as Record<string, unknown>) })
    })
    const firstEvent = received(first)
    const secondEvent = received(second)
    await notifyAccessChanged('staging-multi-instance-org')
    await expect(firstEvent).resolves.toMatchObject({ organizationId: 'staging-multi-instance-org' })
    await expect(secondEvent).resolves.toMatchObject({ organizationId: 'staging-multi-instance-org' })
  })
})
