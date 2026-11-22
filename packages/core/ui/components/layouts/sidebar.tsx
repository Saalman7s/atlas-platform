// Source: vendor/metronic/metronic-tailwind-react-starter-kit/components/layouts/layout-1/components/sidebar.tsx
'use client'

import { ReactNode } from 'react'
import { ChevronFirst, Menu } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { cn } from '../../lib/utils'
import { Button } from '../ui/button'
import { useIsMobile } from '../../hooks/use-mobile'

// Literal class maps — Tailwind scans static strings; never use template literals
// like `${bp}:fixed` or the scanner cannot see the class.
// `hidden` on mobile prevents the sidebar from flowing in the document
// on SSR (where useIsMobile() returns false and the sidebar IS in the initial
// HTML). Without it, a 280 px block sits in the flex body on a 375 px viewport,
// pushing total scrollWidth to ~585 px before any JS has run.
const wrapperClasses = {
  lg: 'hidden lg:border-e lg:border-border lg:fixed lg:top-0 lg:bottom-0 lg:z-20 lg:flex',
  md: 'hidden md:border-e md:border-border md:fixed md:top-[var(--header-height)] md:bottom-0 md:z-20 md:flex lg:top-0',
} as const

const headerClasses = {
  lg: 'sidebar-header hidden lg:flex items-center relative justify-between px-3 lg:px-6 shrink-0',
  md: 'sidebar-header hidden md:flex items-center relative justify-between px-3 lg:px-6 shrink-0',
} as const

interface SidebarProps {
  logo?: ReactNode
  isCollapsed: boolean
  onToggleCollapse: () => void
  /**
   * Called on tablet (768–1023 px) when `breakpoint='md'`.
   * Typically a full hide/show toggle, while `onToggleCollapse` collapses to 80 px.
   * Falls back to `onToggleCollapse` when not provided.
   */
  onTabletToggle?: () => void
  /**
   * At which breakpoint the sidebar becomes visible and fixed.
   * - `'lg'` (default): sidebar is visible from 1024 px — existing behaviour;
   *   all other apps are unaffected.
   * - `'md'`: sidebar is visible from 768 px; on tablet it starts below the
   *   fixed page-header (`top: var(--header-height)`), on desktop at `top: 0`.
   */
  breakpoint?: 'md' | 'lg'
  children: ReactNode
}

export function Sidebar({
  logo,
  isCollapsed,
  onToggleCollapse,
  onTabletToggle,
  breakpoint = 'lg',
  children,
}: SidebarProps) {
  const { t } = useTranslation()
  // Always called (rules of hooks); only meaningful when breakpoint='md'.
  const isMobileOrTablet = useIsMobile(1024)
  const isDesktop = !isMobileOrTablet

  // On tablet with md breakpoint: use dedicated handler (full hide) if provided.
  const isTabletMode = breakpoint === 'md' && !isDesktop
  const handleToggle = isTabletMode
    ? (onTabletToggle ?? onToggleCollapse)
    : onToggleCollapse

  const ariaLabelKey = isCollapsed
    ? t('atlasUi.sidebar.openMenu', { defaultValue: 'Open menu' })
    : t('atlasUi.sidebar.closeMenu', { defaultValue: 'Close menu' })
  const tabletAriaLabel = t('atlasUi.sidebar.closeMenu', { defaultValue: 'Close menu' })

  return (
    <div
      className={cn(
        'sidebar bg-background',
        wrapperClasses[breakpoint],
        'flex-col items-stretch shrink-0',
        'dark',
      )}
    >
      <div className={headerClasses[breakpoint]}>
        {logo}
        <Button
          onClick={handleToggle}
          size="sm"
          mode="icon"
          variant="outline"
          className={cn(
            'size-7 absolute start-full top-2/4 rtl:translate-x-2/4 -translate-x-2/4 -translate-y-2/4',
            // Rotation only applies in desktop collapse mode, not tablet hide mode.
            !isTabletMode && (isCollapsed ? 'ltr:rotate-180' : 'rtl:rotate-180'),
          )}
          aria-label={isTabletMode ? tabletAriaLabel : ariaLabelKey}
        >
          {isTabletMode ? (
            <Menu className="size-4!" />
          ) : (
            <ChevronFirst className="size-4!" />
          )}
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
