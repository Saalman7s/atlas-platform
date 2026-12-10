export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { startPushWorker } = await import('./lib/push-queue')
    startPushWorker()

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
  }
}
