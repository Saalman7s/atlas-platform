// Source: apps/etebar/hooks/use-sidebar.ts
'use client'

import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface SidebarState {
  isOpen: boolean
  isCollapsed: boolean
  toggle: () => void
  open: () => void
  close: () => void
  toggleCollapse: () => void
  /** مقدار isCollapsed را مستقیم تنظیم می‌کند — برای صفحاتی که ورود به آن‌ها
   * سایدبار را می‌بندند و خروج از آن‌ها وضعیت قبلی را برمی‌گردانند. */
  setCollapsed: (val: boolean) => void
}

export const useSidebar = create<SidebarState>()(
  persist(
    (set) => ({
      isOpen: true,
      isCollapsed: false,
      toggle: () => set((s) => ({ isOpen: !s.isOpen })),
      open: () => set({ isOpen: true }),
      close: () => set({ isOpen: false }),
      toggleCollapse: () => set((s) => ({ isCollapsed: !s.isCollapsed })),
      setCollapsed: (val: boolean) => set({ isCollapsed: val }),
    }),
    { name: 'sidebar-state' }
  )
)
