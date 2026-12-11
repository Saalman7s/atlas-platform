export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { startPushWorker } = await import('./lib/push-queue')
    startPushWorker()

    // Payment reconcile (every 5 min) for stuck PENDING transactions.
    const { runPaymentReconcile } = await import('./bonyad/lib/payments/reconcile')
    setInterval(() => { void runPaymentReconcile() }, 5 * 60 * 1000).unref?.()
    void runPaymentReconcile()

    // Daily attendance reminder scheduler (in-process).
    const REMIND_HOUR = Number(process.env.REMIND_HOUR ?? 8)
    let lastRunDate = ''
    const tick = async () => {
      const now = new Date()
      if (now.getHours() !== REMIND_HOUR) return
      const today = now.toISOString().slice(0, 10)
      if (lastRunDate === today) return
      lastRunDate = today
      try {
        const secret = process.env.CRON_SECRET ?? ''
        const { POST } = await import('./app/api/attendance/remind/route')
        const req = new Request('http://localhost/api/attendance/remind', {
          method: 'POST',
          headers: secret ? { 'x-cron-secret': secret } : {},
        })
        await POST(req)
        console.log('[remind] daily reminder triggered')
      } catch (e) {
        console.error('[remind] failed', e instanceof Error ? e.message : e)
      }
    }
    setInterval(() => { void tick() }, 60 * 60 * 1000).unref?.()
    // Run once on startup in case the hour already matches.
    void tick()

    // Weekly parent digest scheduler (Monday 09:00).
    let lastDigestWeek = ''
    const digestTick = async () => {
      const now = new Date()
      if (now.getDay() !== 1 || now.getHours() !== 9) return
      const week = `${now.getFullYear()}-W${Math.ceil((now.getTime() - new Date(now.getFullYear(), 0, 1).getTime()) / 604800000)}`
      if (lastDigestWeek === week) return
      lastDigestWeek = week
      try {
        const secret = process.env.CRON_SECRET ?? ''
        const { POST } = await import('./app/api/attendance/digest/route')
        const req = new Request('http://localhost/api/attendance/digest', {
          method: 'POST',
          headers: secret ? { 'x-cron-secret': secret } : {},
        })
        await POST(req)
        console.log('[digest] weekly parent digest triggered')
      } catch (e) {
        console.error('[digest] failed', e instanceof Error ? e.message : e)
      }
    }
    setInterval(() => { void digestTick() }, 60 * 60 * 1000).unref?.()
    void digestTick()

    // Daily excuse SLA scheduler (overdue requests).
    const SLA_HOUR = Number(process.env.SLA_HOUR ?? 10)
    let lastSlaDate = ''
    const slaTick = async () => {
      const now = new Date()
      if (now.getHours() !== SLA_HOUR) return
      const today = now.toISOString().slice(0, 10)
      if (lastSlaDate === today) return
      lastSlaDate = today
      try {
        const secret = process.env.CRON_SECRET ?? ''
        const { POST } = await import('./app/api/attendance/excuse-requests/sla/route')
        const req = new Request('http://localhost/api/attendance/excuse-requests/sla', {
          method: 'POST',
          headers: secret ? { 'x-cron-secret': secret } : {},
        })
        await POST(req)
        console.log('[excuse-sla] triggered')
      } catch (e) {
        console.error('[excuse-sla] failed', e instanceof Error ? e.message : e)
      }
    }
    setInterval(() => { void slaTick() }, 60 * 60 * 1000).unref?.()
    void slaTick()

    // Daily stale push subscription cleanup (03:00).
    let lastCleanupDate = ''
    const cleanupTick = async () => {
      const now = new Date()
      if (now.getHours() !== 3) return
      const today = now.toISOString().slice(0, 10)
      if (lastCleanupDate === today) return
      lastCleanupDate = today
      try {
        const { cleanupStalePushSubscriptions } = await import('./lib/push')
        await cleanupStalePushSubscriptions()
      } catch (e) {
        console.error('[push-cleanup] failed', e instanceof Error ? e.message : e)
      }
    }
    setInterval(() => { void cleanupTick() }, 60 * 60 * 1000).unref?.()
    void cleanupTick()

    // Daily audit-log retention purge (04:00).
    let lastRetentionDate = ''
    const retentionTick = async () => {
      const now = new Date()
      if (now.getHours() !== 4) return
      const today = now.toISOString().slice(0, 10)
      if (lastRetentionDate === today) return
      lastRetentionDate = today
      try {
        const secret = process.env.CRON_SECRET ?? ''
        const { POST } = await import('./app/api/attendance/audit/retention/route')
        const req = new Request('http://localhost/api/attendance/audit/retention', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...(secret ? { 'x-cron-secret': secret } : {}) },
          body: JSON.stringify({ days: 90 }),
        })
        const res = await POST(req)
        console.log('[audit-retention] triggered', res.status)
      } catch (e) {
        console.error('[audit-retention] failed', e instanceof Error ? e.message : e)
      }
    }
    setInterval(() => { void retentionTick() }, 60 * 60 * 1000).unref?.()
    void retentionTick()

    // Weekly backup snapshot (Sunday 02:00).
    let lastBackupWeek = ''
    const backupTick = async () => {
      const now = new Date()
      if (now.getDay() !== 0 || now.getHours() !== 2) return
      const week = `${now.getFullYear()}-W${Math.ceil((now.getTime() - new Date(now.getFullYear(), 0, 1).getTime()) / 604800000)}`
      if (lastBackupWeek === week) return
      lastBackupWeek = week
      try {
        const secret = process.env.CRON_SECRET ?? ''
        const { GET } = await import('./app/api/attendance/backup/route')
        const req = new Request('http://localhost/api/attendance/backup', {
          headers: secret ? { 'x-cron-secret': secret } : {},
        })
        const res = await GET(req)
        console.log('[attendance-backup] triggered', res.status)

        // Clean up backup files older than 30 days.
        try {
          const { readdir, stat, unlink } = await import('node:fs/promises')
          const { join } = await import('node:path')
          const backupDir = process.env.BACKUP_DIR || join(process.cwd(), 'backups')
          const entries = await readdir(backupDir).catch(() => [])
          const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000
          for (const name of entries) {
            if (!name.startsWith('backup-') || !name.endsWith('.json')) continue
            const full = join(backupDir, name)
            const info = await stat(full).catch(() => null)
            if (info && info.mtimeMs < cutoff) await unlink(full).catch(() => {})
          }
        } catch (e) {
          console.error('[attendance-backup] cleanup failed', e instanceof Error ? e.message : e)
        }
      } catch (e) {
        console.error('[attendance-backup] failed', e instanceof Error ? e.message : e)
      }
    }
    setInterval(() => { void backupTick() }, 60 * 60 * 1000).unref?.()
    void backupTick()
  }
}
