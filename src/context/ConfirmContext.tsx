import React, { createContext, useContext, useState, useCallback, useEffect, useRef } from "react";
import { AlertTriangle, X } from "lucide-react";
import { useTranslation } from "../i18n/LanguageContext";

export interface ConfirmOptions {
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: "danger" | "warning";
}

interface ActiveConfirm extends ConfirmOptions {
  resolve: (value: boolean) => void;
}

const ConfirmContext = createContext<((options: ConfirmOptions) => Promise<boolean>) | undefined>(
  undefined
);

export const ConfirmProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { t } = useTranslation();
  const [active, setActive] = useState<ActiveConfirm | null>(null);
  const cancelBtnRef = useRef<HTMLButtonElement>(null);

  const confirm = useCallback((options: ConfirmOptions): Promise<boolean> => {
    return new Promise((resolve) => {
      setActive((prev) => {
        if (prev) prev.resolve(false);
        return { ...options, resolve };
      });
    });
  }, []);

  const handleClose = useCallback((result: boolean) => {
    setActive((prev) => {
      if (prev) prev.resolve(result);
      return null;
    });
  }, []);

  useEffect(() => {
    if (!active) return;
    setTimeout(() => cancelBtnRef.current?.focus(), 20);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        handleClose(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [active, handleClose]);

  const isWarning = active?.variant === "warning";

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}

      {active && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="lockin-confirm-title"
          className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center sm:p-4 bg-black/70 backdrop-blur-sm"
          onClick={() => handleClose(false)}
        >
          <div
            className="w-full sm:max-w-sm liquid-lens-raised rounded-t-2xl sm:rounded-2xl border border-border-strong shadow-2xl overflow-hidden pb-safe sm:pb-0"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <div
                    className={`size-9 rounded-xl border flex items-center justify-center shrink-0 ${
                      isWarning
                        ? "bg-amber-500/15 border-amber-500/30 text-amber-400"
                        : "bg-rose-500/15 border-rose-500/30 text-rose-400"
                    }`}
                  >
                    <AlertTriangle className="size-4" />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <h3
                      id="lockin-confirm-title"
                      className="text-sm font-semibold text-foreground break-words"
                    >
                      {active.title}
                    </h3>
                    {active.description && (
                      <p className="text-xs text-muted-foreground leading-relaxed break-words line-clamp-3">
                        {active.description}
                      </p>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleClose(false)}
                  className="p-1 rounded-lg text-muted-foreground hover:text-foreground cursor-pointer shrink-0"
                  aria-label={t.common.close}
                >
                  <X className="size-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 sm:flex sm:justify-end gap-2 pt-2 border-t border-border">
                <button
                  ref={cancelBtnRef}
                  type="button"
                  onClick={() => handleClose(false)}
                  className="py-2.5 sm:py-2 px-4 rounded-xl bg-surface border border-border text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-surface-raised transition-colors cursor-pointer"
                >
                  {active.cancelLabel || t.common.cancel}
                </button>
                <button
                  type="button"
                  onClick={() => handleClose(true)}
                  className={`py-2.5 sm:py-2 px-4 rounded-xl text-xs font-semibold transition-colors cursor-pointer shadow-sm ${
                    isWarning
                      ? "bg-amber-500 hover:bg-amber-400 text-background"
                      : "bg-rose-500 hover:bg-rose-400 text-white"
                  }`}
                >
                  {active.confirmLabel || t.common.delete}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </ConfirmContext.Provider>
  );
};

export function useConfirm() {
  const ctx = useContext(ConfirmContext);
  if (!ctx) {
    throw new Error("useConfirm must be used within a ConfirmProvider");
  }
  return ctx;
}
