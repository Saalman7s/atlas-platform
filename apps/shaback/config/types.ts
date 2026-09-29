import { type LucideIcon } from 'lucide-react';
import { WorkspaceType } from '@/types';

export interface MenuItem {
  title?: string;
  icon?: LucideIcon;
  path?: string;
  rootPath?: string;
  childrenIndex?: number;
  heading?: string;
  children?: MenuConfig;
  disabled?: boolean;
  requiresAdmin?: boolean;
  requiresPermission?: string;
  collapse?: boolean;
  collapseTitle?: string;
  expandTitle?: string;
  badge?: string;
  separator?: boolean;
  hideFromMenu?: boolean;
  /** If set, item is only shown/enabled when the active workspace is one of these types */
  requiresWorkspaceType?: WorkspaceType[];
}

export type MenuConfig = MenuItem[];

export interface Settings {
  container: 'fixed' | 'fluid';
  layout: string;
  layouts: {
    main: {
      sidebarCollapse: boolean;
      sidebarTheme: 'light' | 'dark';
    };
  };
}
