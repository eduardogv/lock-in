import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import type { TextSize } from "../types/database";

interface TextSizeContextValue {
  textSize: TextSize;
  setTextSize: (size: TextSize) => void;
  scalePercent: number;
}

const SCALE_MAP: Record<TextSize, number> = {
  normal: 100,
  comfortable: 110,
  large: 120,
  xlarge: 130,
};

const STORAGE_KEY = "lockin_text_size";

const TextSizeContext = createContext<TextSizeContextValue | undefined>(undefined);

export const TextSizeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [textSize, setTextSizeState] = useState<TextSize>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === "normal" || saved === "comfortable" || saved === "large" || saved === "xlarge") {
        return saved;
      }
    } catch {
      // Ignore storage access errors
    }
    return "normal";
  });

  useEffect(() => {
    document.documentElement.setAttribute("data-text-size", textSize);
  }, [textSize]);

  const setTextSize = useCallback((nextSize: TextSize) => {
    setTextSizeState(nextSize);
    document.documentElement.setAttribute("data-text-size", nextSize);
    try {
      localStorage.setItem(STORAGE_KEY, nextSize);
    } catch {
      // Ignore storage access errors
    }
  }, []);

  return (
    <TextSizeContext.Provider
      value={{
        textSize,
        setTextSize,
        scalePercent: SCALE_MAP[textSize],
      }}
    >
      {children}
    </TextSizeContext.Provider>
  );
};

export function useTextSize(): TextSizeContextValue {
  const ctx = useContext(TextSizeContext);
  if (!ctx) {
    throw new Error("useTextSize must be used within a TextSizeProvider");
  }
  return ctx;
}
