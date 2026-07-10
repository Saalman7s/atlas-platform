'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

type Path = string;

type SettingsContextType<T> = {
  getOption: <V = any>(path: Path) => V;
  setOption: <V = any>(path: Path, value: V) => void;
  storeOption: <V = any>(path: Path, value: V) => void;
  settings: T;
};

const SettingsContext = createContext<SettingsContextType<any> | undefined>(
  undefined,
);

const LOCAL_STORAGE_PREFIX = 'app_settings_';

// Utility to safely access localStorage
const isBrowser = () => typeof window !== 'undefined';

function getFromPath(obj: any, path: string): any {
  return path.split('.').reduce((acc, part) => acc?.[part], obj);
}

function setToPath(obj: any, path: string, value: any): any {
  const keys = path.split('.');
  const lastKey = keys.pop()!;
  const lastObj = keys.reduce((acc, key) => (acc[key] ??= {}), obj);
  lastObj[lastKey] = value;
  return { ...obj };
}

function storeLeaf(path: string, value: unknown) {
  if (!isBrowser()) return;
  try {
    localStorage.setItem(
      `${LOCAL_STORAGE_PREFIX}${path}`,
      JSON.stringify(value),
    );
  } catch (err) {
    console.error('LocalStorage write error:', err);
  }
}

function getLeafFromStorage(path: string): any {
  if (!isBrowser()) return undefined;
  try {
    const item = localStorage.getItem(`${LOCAL_STORAGE_PREFIX}${path}`);
    return item ? JSON.parse(item) : undefined;
  } catch (err) {
    console.error('LocalStorage read error:', err);
    return undefined;
  }
}

export interface SettingsProviderProps<T> {
  initialSettings: T;
  children: React.ReactNode;
}

export function SettingsProvider<T extends Record<string, any>>({
  initialSettings,
  children,
}: SettingsProviderProps<T>) {
  const [settings, setSettings] = useState<T>(() =>
    structuredClone(initialSettings),
  );

  // Load settings from localStorage after mount
  useEffect(() => {
    if (!isBrowser()) return;

    const init = structuredClone(initialSettings);
    Object.keys(localStorage)
      .filter((key) => key.startsWith(LOCAL_STORAGE_PREFIX))
      .forEach((key) => {
        const path = key.replace(LOCAL_STORAGE_PREFIX, '');
        const value = getLeafFromStorage(path);
        if (value !== undefined) {
          setToPath(init, path, value);
        }
      });
    // eslint-disable-next-line react-hooks/set-state-in-effect -- hydrates state from localStorage (external system) on mount
    setSettings(init);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only run once on mount
  }, []);

  const getOption = useCallback(
    <V,>(path: string): V => {
      return getFromPath(settings, path) as V;
    },
    [settings],
  );

  const setOption = useCallback(<V,>(path: string, value: V) => {
    setSettings((prev) => setToPath({ ...prev }, path, value));
  }, []);

  const storeOption = useCallback(<V,>(path: string, value: V) => {
    setSettings((prev) => {
      const newSettings = setToPath({ ...prev }, path, value);
      storeLeaf(path, value);
      return newSettings;
    });
  }, []);

  // Memoize context value to prevent unnecessary re-renders
  const contextValue = useMemo(
    () => ({ getOption, setOption, storeOption, settings }),
    [getOption, setOption, storeOption, settings],
  );

  return (
    <SettingsContext.Provider value={contextValue}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings<T = any>(): SettingsContextType<T> {
  const ctx = useContext(SettingsContext);
  if (!ctx) {
    throw new Error('useSettings must be used within a SettingsProvider');
  }
  return ctx as SettingsContextType<T>;
}
