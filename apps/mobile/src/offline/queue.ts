import { createIdempotencyKey, isRoshdanehApiError } from '@atlas/api-roshdaneh'
import { readJson, writeJson } from './storage'

export type QueueKind = 'attendance.create'

export type QueueItem = {
  id: string
  kind: QueueKind
  payload: unknown
  createdAt: string
  status: 'pending' | 'failed'
  error?: string
  attempts: number
}

export type QueueExecutor = (item: QueueItem) => Promise<void>

export type FlushResult = { sent: number; failed: number }

const QUEUE_KEY = 'roshdaneh.mobile.queue.v1'

let activeFlush: Promise<FlushResult> | null = null

export async function readQueue(): Promise<QueueItem[]> {
  const items = await readJson<QueueItem[]>(QUEUE_KEY)
  return Array.isArray(items) ? items : []
}

export async function writeQueue(items: QueueItem[]): Promise<void> {
  await writeJson(QUEUE_KEY, items)
}

export async function enqueueMutation(kind: QueueKind, payload: unknown): Promise<QueueItem> {
  const items = await readQueue()
  const item: QueueItem = {
    id: createIdempotencyKey(),
    kind,
    payload,
    createdAt: new Date().toISOString(),
    status: 'pending',
    attempts: 0,
  }
  await writeQueue([...items, item])
  return item
}

export function retryableStatus(status: number | null): boolean {
  return status === null || status === 0 || status === 401 || status === 408 || status === 429 || status >= 500
}

export function flushQueue(executor: QueueExecutor): Promise<FlushResult> {
  if (activeFlush) return activeFlush
  activeFlush = (async () => {
    let items = await readQueue()
    let sent = 0
    let failed = 0
    for (const item of items) {
      if (item.status !== 'pending') continue
      try {
        await executor(item)
        items = items.filter((current) => current.id !== item.id)
        await writeQueue(items)
        sent += 1
      } catch (error) {
        const status = isRoshdanehApiError(error) ? error.status : null
        if (retryableStatus(status)) break
        item.status = 'failed'
        item.attempts += 1
        item.error = isRoshdanehApiError(error) ? error.message : 'ارسال انجام نشد.'
        await writeQueue(items)
        failed += 1
      }
    }
    return { sent, failed }
  })().finally(() => {
    activeFlush = null
  })
  return activeFlush
}

export async function markItemPending(id: string): Promise<void> {
  const items = await readQueue()
  await writeQueue(items.map((item) => (item.id === id ? { ...item, status: 'pending', error: undefined } : item)))
}

export async function removeItem(id: string): Promise<void> {
  const items = await readQueue()
  await writeQueue(items.filter((item) => item.id !== id))
}
