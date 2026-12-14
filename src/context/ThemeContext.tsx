import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import type { ThemeId } from "../types/database";
import {
  DEFAULT_THEME_ID,
  THEME_STORAGE_KEY,
  buildThemeFaviconDataUri,
  getThemeDefinition,
  isValidThemeId,
  type ThemeDefinition,
} from "../lib/themes";

interface ThemeContextValue {
  theme: ThemeId;
  themeDef: ThemeDefinition;
  setTheme: (nextTheme: ThemeId) => void;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

function applyThemeToDocument(themeId: ThemeId): void {
  if (typeof document === "undefined") return;
  const def = getThemeDefinition(themeId);
  const root = document.documentElement;
  root.setAttribute("data-theme", def.id);
  root.classList.toggle("dark", def.mode === "dark");
  root.style.colorScheme = def.mode;
  root.style.backgroundColor = def.themeColor;
  if (document.body) {
    document.body.style.backgroundColor = def.themeColor;
  }
  const metaThemeColor = document.querySelector('meta[name="theme-color"]');
  if (metaThemeColor) {
    metaThemeColor.setAttribute("content", def.themeColor);
  }
  const faviconLink = document.querySelector('link[rel="icon"]');
  if (faviconLink) {
    faviconLink.setAttribute("href", buildThemeFaviconDataUri(def));
  }
}

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setThemeState] = useState<ThemeId>(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (isValidThemeId(saved)) {
        return saved;
      }
    } catch {
      // Ignore storage access errors
    }
    return DEFAULT_THEME_ID;
  });

  useEffect(() => {
    applyThemeToDocument(theme);
  }, [theme]);

  const setTheme = useCallback((nextTheme: ThemeId) => {
    setThemeState(nextTheme);
    applyThemeToDocument(nextTheme);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    } catch {
      // Ignore storage access errors
    }
  }, []);

  return (
    <ThemeContext.Provider
      value={{
        theme,
        themeDef: getThemeDefinition(theme),
        setTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return ctx;
}
