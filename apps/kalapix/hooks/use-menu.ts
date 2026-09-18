import { MenuItem } from '@/config/menu'

export function useMenu(pathname: string) {
  const isActive = (path: string | undefined): boolean => {
    if (!path) return false
    return path === '/' ? path === pathname : pathname.startsWith(path)
  }

  const getCurrentItem = (items: MenuItem[]): MenuItem | undefined =>
    items.find((item) => item.path && isActive(item.path))

  const getBreadcrumb = (items: MenuItem[]): MenuItem[] => {
    for (const item of items) {
      if (item.path && isActive(item.path)) return [item]
    }
    return []
  }

  return { isActive, getCurrentItem, getBreadcrumb }
}
