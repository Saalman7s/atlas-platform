'use client'

// Card 17 (BRB-M1) — dashboard template: registers /sw.js once per mount and renders the
// offline indicator alongside {children}.
//
// Why template.tsx and not layout.tsx: layout.tsx (card 5) wraps every render with the sidebar
// shell and must not be touched here. Next.js renders this template inside that layout on every
// navigation; navigator.serviceWorker.register() is idempotent so re-running per mount is safe.
//
// PWA installability note: navigator.serviceWorker requires a secure context (localhost or https).
// At the demo URL (http://192.168.2.11:3017) the install prompt will NOT appear — service workers
// are disabled by browsers over plain http on non-localhost origins. The offline queue operates
// under the same constraint. This is a known demo-environment limit, not a bug.

import { useEffect } from 'react'
import { OfflineIndicator } from './_components/offline/offline-indicator'

export default function DashboardTemplate({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return

    navigator.serviceWorker
      .register('/sw.js')
      .catch((err) => {
        // Registration failures are non-fatal: the app still works online; the queue just
        // won't survive a tab close. Log quietly so DevTools shows it without breaking the UI.
        console.warn('[barname] service worker registration failed:', err)
      })
  }, [])

  return (
    <>
      {children}
      <OfflineIndicator />
    </>
  )
}
