// Source: vendor/metronic/metronic-tailwind-react-demos/hooks/use-menu.ts
// (مسیر مصرف: apps/etebar/hooks/use-menu.ts)
import { MenuItem } from '@/config/menu'

interface UseMenuReturn {
  isActive: (path: string | undefined) => boolean
  hasActiveChild: (children: MenuItem[] | undefined) => boolean
  isItemActive: (item: MenuItem) => boolean
  getCurrentItem: (items: MenuItem[]) => MenuItem | undefined
  getBreadcrumb: (items: MenuItem[]) => MenuItem[]
}

export const useMenu = (pathname: string): UseMenuReturn => {
  const isActive = (path: string | undefined): boolean => {
    if (!path) return false
    if (path === '/') return path === pathname
    return pathname.startsWith(path)
  }

  const hasActiveChild = (children: MenuItem[] | undefined): boolean => {
    if (!children || !Array.isArray(children)) return false
    return children.some(
      (child) =>
        (child.path && isActive(child.path)) ||
        (child.children && hasActiveChild(child.children)),
    )
  }

  const isItemActive = (item: MenuItem): boolean => {
    return (
      (item.path ? isActive(item.path) : false) ||
      (item.children ? hasActiveChild(item.children) : false)
    )
  }

  const getCurrentItem = (items: MenuItem[]): MenuItem | undefined => {
    for (const item of items) {
      if (item.path && isActive(item.path)) {
        if (item.children && item.children.length > 0) {
          const childMatch = getCurrentItem(item.children)
          return childMatch || item
        }
        return item
      }
      if (item.children && item.children.length > 0) {
        const childMatch = getCurrentItem(item.children)
        if (childMatch) return childMatch
      }
    }
    return undefined
  }

  const getBreadcrumb = (items: MenuItem[]): MenuItem[] => {
    const findBreadcrumb = (
      nodes: MenuItem[],
      breadcrumb: MenuItem[] = [],
    ): MenuItem[] => {
      for (const item of nodes) {
        const current = [...breadcrumb, item]
        // فرزندان قبل از خودِ آیتم چک می‌شن — چون مسیر فرزند با startsWith روی مسیر والد هم match می‌کنه
        // (مثلاً /dashboard/reports/waybills روی /dashboard/reports) و باید مسیر دقیق‌تر برنده بشه
        if (item.children && item.children.length > 0) {
          const child = findBreadcrumb(item.children, current)
          if (child.length > current.length) return child
        }
        if (item.path && isActive(item.path)) return current
      }
      return breadcrumb
    }

    const breadcrumb = findBreadcrumb(items)
    return breadcrumb.length > 0 ? breadcrumb : []
  }

  return { isActive, hasActiveChild, isItemActive, getCurrentItem, getBreadcrumb }
}
