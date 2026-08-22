import { MenuItem } from '@/config/menu'

export function useMenu(pathname: string) {
  const isActive = (path: string): boolean =>
    path === '/' ? path === pathname : pathname.startsWith(path)

  const getCurrentItem = (items: MenuItem[]): MenuItem | undefined =>
    items.find((item) => isActive(item.path))

  return { isActive, getCurrentItem }
}
