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

export const APP_SETTINGS: Settings = {
  layout: 'main',
  container: 'fixed',
  layouts: {
    main: {
      sidebarCollapse: false,
      sidebarTheme: 'light',
    },
  },
};
