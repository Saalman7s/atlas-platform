// Source: vendor/metronic/metronic-tailwind-react-starter-kit/hooks/use-menu.ts
import { type MenuItem } from '@/config/menu';

interface UseMenuReturn {
  isActive: (path: string | undefined) => boolean;
  hasActiveChild: (children: MenuItem[] | undefined) => boolean;
  isItemActive: (item: MenuItem) => boolean;
  getCurrentItem: (items: MenuItem[]) => MenuItem | undefined;
  getBreadcrumb: (items: MenuItem[]) => MenuItem[];
}

export const useMenu = (pathname: string): UseMenuReturn => {
  const isActive = (path: string | undefined): boolean => {
    if (!path) return false;
    if (path === '/') return path === pathname;
    return pathname === path || pathname.startsWith(`${path}/`);
  };

  const hasActiveChild = (children: MenuItem[] | undefined): boolean => {
    if (!children) return false;
    return children.some(
      (child) => (child.path && isActive(child.path)) || hasActiveChild(child.children),
    );
  };

  const isItemActive = (item: MenuItem): boolean =>
    (item.path ? isActive(item.path) : false) ||
    (item.children ? hasActiveChild(item.children) : false);

  const getCurrentItem = (items: MenuItem[]): MenuItem | undefined => {
    for (const item of items) {
      if (item.path && isActive(item.path)) return item;
      if (item.children) {
        const match = getCurrentItem(item.children);
        if (match) return match;
      }
    }
    return undefined;
  };

  const getBreadcrumb = (items: MenuItem[]): MenuItem[] => {
    const find = (nodes: MenuItem[], crumb: MenuItem[] = []): MenuItem[] => {
      for (const item of nodes) {
        const next = [...crumb, item];
        if (item.path && isActive(item.path)) return next;
        if (item.children) {
          const r = find(item.children, next);
          if (r.length > next.length) return r;
        }
      }
      return crumb;
    };
    return find(items);
  };

  return { isActive, hasActiveChild, isItemActive, getCurrentItem, getBreadcrumb };
};
