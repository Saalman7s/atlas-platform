import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import NetInfo, { type NetInfoState } from '@react-native-community/netinfo'
import {
  createRoshdanehClient,
  type AttendanceSessionInput,
  type RoshdanehClient,
} from '@atlas/api-roshdaneh'
import { apiBaseUrl } from '../shell/api'
import { useAuth } from '../shell/auth-context'
import {
  enqueueMutation,
  flushQueue,
  markItemPending,
  readQueue,
  removeItem,
  type QueueItem,
} from './queue'
import { readJson, writeJson } from './storage'

const LAST_SYNC_KEY = 'roshdaneh.mobile.lastSyncAt.v1'

type OfflineState = {
  online: boolean
  syncing: boolean
  items: QueueItem[]
  pendingCount: number
  failedItems: QueueItem[]
  lastSyncAt: string | null
  submitAttendance: (input: AttendanceSessionInput) => Promise<QueueItem>
  sync: () => Promise<void>
  retryFailed: (id: string) => Promise<void>
  removeFailed: (id: string) => Promise<void>
  refreshQueue: () => Promise<void>
}

const OfflineContext = createContext<OfflineState | null>(null)

export function OfflineProvider({ children }: { children: React.ReactNode }) {
  const { status, activeTenantId, withFreshToken } = useAuth()
  const client = useMemo<RoshdanehClient>(() => createRoshdanehClient({ baseUrl: apiBaseUrl }), [])
  const [online, setOnline] = useState(true)
  const [syncing, setSyncing] = useState(false)
  const [items, setItems] = useState<QueueItem[]>([])
  const [lastSyncAt, setLastSyncAt] = useState<string | null>(null)
  const syncingRef = useRef(false)

  const refreshQueue = useCallback(async () => {
    setItems(await readQueue())
  }, [])

  const execute = useCallback(
    async (item: QueueItem) => {
      if (item.kind === 'attendance.create') {
        await withFreshToken((token) =>
          client.createAttendanceSession(
            { accessToken: token, tenantId: activeTenantId },
            item.payload as AttendanceSessionInput,
            item.id,
          ),
        )
      }
    },
    [activeTenantId, client, withFreshToken],
  )

  const sync = useCallback(async () => {
    if (syncingRef.current || !online || status !== 'signedIn') return
    syncingRef.current = true
    setSyncing(true)
    try {
      const result = await flushQueue(execute)
      if (result.sent > 0) {
        const timestamp = new Date().toISOString()
        await writeJson(LAST_SYNC_KEY, timestamp)
        setLastSyncAt(timestamp)
      }
      await refreshQueue()
    } finally {
      syncingRef.current = false
      setSyncing(false)
    }
  }, [execute, online, refreshQueue, status])

  useEffect(() => {
    void refreshQueue()
    void readJson<string>(LAST_SYNC_KEY).then((value) => setLastSyncAt(typeof value === 'string' ? value : null))
  }, [refreshQueue])

  useEffect(() => {
    const update = (state: NetInfoState) => {
      setOnline(Boolean(state.isConnected && state.isInternetReachable !== false))
    }
    const unsubscribe = NetInfo.addEventListener(update)
    void NetInfo.fetch().then(update).catch(() => undefined)
    return unsubscribe
  }, [])

  const pendingCount = items.filter((item) => item.status === 'pending').length
  const failedItems = useMemo(() => items.filter((item) => item.status === 'failed'), [items])

  useEffect(() => {
    if (online && status === 'signedIn' && pendingCount > 0) void sync()
  }, [online, pendingCount, status, sync])

  const submitAttendance = useCallback(
    async (input: AttendanceSessionInput) => {
      const item = await enqueueMutation('attendance.create', input)
      await refreshQueue()
      if (online && status === 'signedIn') void sync()
      return item
    },
    [online, refreshQueue, status, sync],
  )

  const retryFailed = useCallback(
    async (id: string) => {
      await markItemPending(id)
      await refreshQueue()
      void sync()
    },
    [refreshQueue, sync],
  )

  const removeFailed = useCallback(
    async (id: string) => {
      await removeItem(id)
      await refreshQueue()
    },
    [refreshQueue],
  )

  const value = useMemo<OfflineState>(
    () => ({
      online,
      syncing,
      items,
      pendingCount,
      failedItems,
      lastSyncAt,
      submitAttendance,
      sync,
      retryFailed,
      removeFailed,
      refreshQueue,
    }),
    [online, syncing, items, pendingCount, failedItems, lastSyncAt, submitAttendance, sync, retryFailed, removeFailed, refreshQueue],
  )

  return <OfflineContext.Provider value={value}>{children}</OfflineContext.Provider>
}

export function useOffline(): OfflineState {
  const context = useContext(OfflineContext)
  if (!context) throw new Error('useOffline must be used inside OfflineProvider')
  return context
}
