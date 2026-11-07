'use client'

// کارت ۶۶: کانتکست نمایش آیتم «کنسول» در منو.
// مقدار از `app/dashboard/layout.tsx` (Server Component) محاسبه می‌شود —
// DB + scopeFor — و به‌صورت prop به این provider پاس می‌شود. کلاینت نقش را
// حدس نمی‌زند؛ SidebarMenu فقط این context را می‌خواند.
//
// 🔴 تصمیم ۶۶: نه JWT، نه `user.role === 'OWNER'` — فقط همین context.
// هر بار که layout سرور چک می‌کند (force-dynamic)، مقدار تازه است.
import { createContext, useContext, type ReactNode } from 'react'

const ConsoleAccessContext = createContext<boolean>(false)

export function ConsoleAccessProvider({
  showConsole,
  children,
}: {
  showConsole: boolean
  children: ReactNode
}) {
  return <ConsoleAccessContext.Provider value={showConsole}>{children}</ConsoleAccessContext.Provider>
}

export function useConsoleAccess(): boolean {
  return useContext(ConsoleAccessContext)
}
