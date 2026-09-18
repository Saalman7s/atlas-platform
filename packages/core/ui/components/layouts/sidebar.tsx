// Source: vendor/metronic/metronic-tailwind-react-starter-kit/components/layouts/layout-1/components/sidebar.tsx
'use client'

import { ReactNode } from 'react'
import { ChevronFirst } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { cn } from '../../lib/utils'
import { Button } from '../ui/button'

interface SidebarProps {
  logo?: ReactNode
  isCollapsed: boolean
  onToggleCollapse: () => void
  children: ReactNode
}

export function Sidebar({ logo, isCollapsed, onToggleCollapse, children }: SidebarProps) {
  const { t } = useTranslation()

  return (
    <div
      className={cn(
        'sidebar bg-background lg:border-e lg:border-border lg:fixed lg:top-0 lg:bottom-0 lg:z-20 lg:flex flex-col items-stretch shrink-0',
        'dark',
      )}
    >
      <div className="sidebar-header hidden lg:flex items-center relative justify-between px-3 lg:px-6 shrink-0">
        {logo}
        <Button
          onClick={onToggleCollapse}
          size="sm"
          mode="icon"
          variant="outline"
          className={cn(
            'size-7 absolute start-full top-2/4 rtl:translate-x-2/4 -translate-x-2/4 -translate-y-2/4',
            isCollapsed ? 'ltr:rotate-180' : 'rtl:rotate-180',
          )}
          aria-label={
            isCollapsed
              ? t('atlasUi.sidebar.openMenu', { defaultValue: 'Open menu' })
              : t('atlasUi.sidebar.closeMenu', { defaultValue: 'Close menu' })
          }
        >
          <ChevronFirst className="size-4!" />
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto overflow-x-hidden">
        <div className="w-(--sidebar-default-width)">
          {children}
        </div>
      </div>
    </div>
  )
}
