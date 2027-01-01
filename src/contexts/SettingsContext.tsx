import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { applyAppearance } from '../lib/appearance';

export interface Settings {
  theme: 'dark' | 'light';
  /** Translucent window and refracting panels. */
  glass: boolean;
  /** Rounded window and controls. */
  rounded: boolean;
}

interface SettingsContextType {
  settings: Settings;
  update: (change: Partial<Settings>) => void;
  toggleTheme: () => void;
}

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

export const useSettings = () => {
  const context = useContext(SettingsContext);
  if (!context) throw new Error('useSettings must be used within a SettingsProvider');
  return context;
};

const readSettings = (): Settings => ({
  theme: localStorage.getItem('theme') === 'light' ? 'light' : 'dark',
  glass: localStorage.getItem('glass') === 'true',
  rounded: localStorage.getItem('rounded') !== 'false',
});

export const SettingsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState(readSettings);

  useEffect(() => {
    for (const [key, value] of Object.entries(settings)) localStorage.setItem(key, String(value));
    applyAppearance(settings);
  }, [settings]);

  const update = useCallback(
    (change: Partial<Settings>) => setSettings(current => ({ ...current, ...change })),
    [],
  );
  const toggleTheme = useCallback(
    () =>
      setSettings(current => ({ ...current, theme: current.theme === 'dark' ? 'light' : 'dark' })),
    [],
  );
  const value = useMemo(
    () => ({ settings, update, toggleTheme }),
    [settings, update, toggleTheme],
  );

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
};
