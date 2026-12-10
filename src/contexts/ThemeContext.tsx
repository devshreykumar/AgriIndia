import React, { createContext, useContext, useEffect, useState } from 'react';

interface ThemeContextValue {
  darkMode: boolean;
  lowBandwidth: boolean;
  toggleDarkMode: () => void;
  toggleLowBandwidth: () => void;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [darkMode, setDarkMode] = useState<boolean>(() => localStorage.getItem('agri_dark') === '1');
  const [lowBandwidth, setLowBandwidth] = useState<boolean>(
    () => localStorage.getItem('agri_low_bw') === '1',
  );

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    localStorage.setItem('agri_dark', darkMode ? '1' : '0');
  }, [darkMode]);

  useEffect(() => {
    localStorage.setItem('agri_low_bw', lowBandwidth ? '1' : '0');
  }, [lowBandwidth]);

  return (
    <ThemeContext.Provider
      value={{
        darkMode,
        lowBandwidth,
        toggleDarkMode: () => setDarkMode((v) => !v),
        toggleLowBandwidth: () => setLowBandwidth((v) => !v),
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}
