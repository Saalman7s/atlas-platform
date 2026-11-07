// Source: apps/vakil-yar/config/settings.config.ts
export interface Settings {
  container: 'fixed' | 'fluid';
  layout: string;
  layouts: {
    demo1: {
      sidebarCollapse: boolean;
      sidebarTheme: 'light' | 'dark';
    };
  };
}

export const APP_SETTINGS: Settings = {
  layout: 'demo1',
  container: 'fixed',
  layouts: {
    demo1: {
      sidebarCollapse: false,
      sidebarTheme: 'light',
    },
  },
};
