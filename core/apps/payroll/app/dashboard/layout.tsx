import { ReactNode } from 'react'
import { getServerSession } from 'next-auth'
import { redirect } from 'next/navigation'
import { authOptions } from '@/lib/auth'

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')

  return (
    <div className="flex h-full w-full">
      {/* Sidebar */}
      <aside className="w-64 shrink-0 border-l border-border bg-sidebar flex flex-col">
        <div className="p-4 border-b border-sidebar-border">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
              <span className="text-primary-foreground text-sm font-bold">ف</span>
            </div>
            <div>
              <p className="text-sm font-semibold text-sidebar-foreground">فیش حقوقی</p>
              <p className="text-xs text-muted-foreground">{session.user?.name}</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-3 flex flex-col gap-1">
          <a
            href="/dashboard"
            className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-sidebar-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
          >
            <span>🏠</span>
            <span>داشبورد</span>
          </a>
          <a
            href="/dashboard/slips"
            className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-sidebar-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
          >
            <span>📄</span>
            <span>فیش‌های حقوقی</span>
          </a>
          <a
            href="/dashboard/personnel"
            className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-sidebar-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
          >
            <span>👥</span>
            <span>پرسنل</span>
          </a>
          <a
            href="/dashboard/contracts"
            className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-sidebar-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
          >
            <span>📋</span>
            <span>پیمان‌ها</span>
          </a>
        </nav>

        <div className="p-3 border-t border-sidebar-border">
          <a
            href="/api/auth/signout"
            className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-muted-foreground hover:bg-accent hover:text-accent-foreground transition-colors w-full"
          >
            <span>🚪</span>
            <span>خروج</span>
          </a>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 overflow-auto p-6">
        {children}
      </main>
    </div>
  )
}
