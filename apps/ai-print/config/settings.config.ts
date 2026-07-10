export interface Settings {
  container: 'fixed' | 'fluid';
  layout: string;
  layouts: {
    demo8: {
      sidebarCollapse: boolean;
      sidebarTheme: 'light' | 'dark';
    };
  };
}

export const APP_SETTINGS: Settings = {
  layout: 'demo8',
  container: 'fixed',
  layouts: {
    demo8: {
      sidebarCollapse: false,
      sidebarTheme: 'light',
    },
  },
};
