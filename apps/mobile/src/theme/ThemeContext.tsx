import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface ThemeColors {
  isDark: boolean;
  bg: string;
  card: string;
  text: string;
  textMuted: string;
  border: string;
  primary: string;
  primarySoft: string;
  accent: string;
  danger: string;
  success: string;
}

const LIGHT: ThemeColors = {
  isDark: false,
  bg: '#f8fafc',
  card: '#ffffff',
  text: '#0f172a',
  textMuted: '#64748b',
  border: '#e2e8f0',
  primary: '#0284c7',
  primarySoft: '#e0f2fe',
  accent: '#7c3aed',
  danger: '#e11d48',
  success: '#059669',
};

const DARK: ThemeColors = {
  isDark: true,
  bg: '#0b1120',
  card: '#162033',
  text: '#f1f5f9',
  textMuted: '#94a3b8',
  border: '#25334d',
  primary: '#38bdf8',
  primarySoft: '#0c4a6e',
  accent: '#a78bfa',
  danger: '#fb7185',
  success: '#34d399',
};

interface ThemeContextValue {
  colors: ThemeColors;
  isDark: boolean;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  colors: LIGHT,
  isDark: false,
  toggleTheme: () => {},
});

const STORAGE_KEY = 'califnco_dark_mode';

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((val) => {
      if (val === 'true') setIsDark(true);
    });
  }, []);

  const toggleTheme = () => {
    setIsDark((prev) => {
      const next = !prev;
      AsyncStorage.setItem(STORAGE_KEY, String(next)).catch(() => {});
      return next;
    });
  };

  return (
    <ThemeContext.Provider value={{ colors: isDark ? DARK : LIGHT, isDark, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = () => useContext(ThemeContext);
