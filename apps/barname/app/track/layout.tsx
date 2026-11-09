// Source: apps/aatilis-panel/app/(public)/layout.tsx:11-13
//
// This is a NESTED layout: <html>/<body>/font and the root providers come from
// `app/layout.tsx`. Nothing here imports an auth or session provider — this is
// a fully public surface with no login link and no sidebar.
import type { ReactNode } from 'react'

export default function TrackLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      {/* Thin branded header — no sidebar, no menu, no login link */}
      <header className="border-b border-border bg-card">
        <div className="container mx-auto flex h-14 items-center px-4">
          <span className="text-base font-bold text-foreground">ردیابی بارنامه</span>
        </div>
      </header>

      <main className="flex-1 container mx-auto px-4 py-8">
        {children}
      </main>

      <footer className="border-t border-border bg-card py-4 text-center text-xs text-muted-foreground">
        سامانه باربری — در محیط دمو هیچ اطلاعات شخصی نمایش داده نمی‌شود
      </footer>
    </div>
  )
}
