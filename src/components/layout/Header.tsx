import React, { useState, useEffect, useRef } from "react";
import { Search, Settings, LogOut, Type, Globe, Palette } from "lucide-react";
import { LockInLogo } from "../common/LockInLogo";
import type { TabId, TextSize } from "../../types/database";
import { useTranslation } from "../../i18n/LanguageContext";
import { useTextSize } from "../../context/TextSizeContext";
import { useTheme } from "../../context/ThemeContext";
import { THEMES } from "../../lib/themes";
import { useAuth } from "../../context/AuthContext";

interface HeaderProps {
  currentTab: TabId;
  onSelectTab: (tab: TabId) => void;
  onOpenCommandPalette: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentTab,
  onSelectTab,
  onOpenCommandPalette,
}) => {
  const { t, lang, setLang } = useTranslation();
  const { textSize, setTextSize, scalePercent } = useTextSize();
  const { theme, setTheme } = useTheme();
  const { user, profile, signOut, updateProfile } = useAuth();

  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isUserMenuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setIsUserMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsUserMenuOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isUserMenuOpen]);

  const tabTitles: Record<TabId, string> = {
    dashboard: t.nav.dashboard,
    clips: t.nav.clips,
    tasks: t.nav.tasks,
    calendar: t.nav.calendar,
    settings: t.nav.settings,
  };

  const displayName =
    profile?.display_name?.trim() ||
    user?.email?.split("@")[0] ||
    "User";
  const userEmail = user?.email || "";
  const userInitial = displayName.charAt(0).toUpperCase();

  const handleTextSizeChange = (nextSize: TextSize) => {
    setTextSize(nextSize);
    updateProfile({ text_size: nextSize }).catch(() => {});
  };

  const handleLanguageToggle = () => {
    const nextLang = lang === "en" ? "es" : "en";
    setLang(nextLang);
    updateProfile({ language: nextLang }).catch(() => {});
  };

  return (
    <header className="sticky top-0 z-40 w-full shrink-0 bg-background/80 backdrop-blur-xl pt-safe">
      <div className="w-full h-[52px] px-4 sm:px-6 flex items-center justify-between gap-3">
        {/* Left: Interlocking rings logo + LOCK IN + Breadcrumb (no border-b, no lightning bolt) */}
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={() => onSelectTab("dashboard")}
            className="flex items-center gap-2 rounded-lg text-foreground hover:opacity-90 transition-opacity focus-ring cursor-pointer"
            aria-label={t.nav.dashboard}
          >
            <LockInLogo className="h-5 sm:h-6 w-auto" />
            <span className="font-sans text-[14px] sm:text-[15px] font-semibold tracking-[0.2em] text-foreground select-none whitespace-nowrap">
              LOCK IN
            </span>
          </button>

          <span className="flex items-center gap-2 text-xs sm:text-sm text-muted-foreground select-none min-w-0 truncate">
            <span className="text-muted-foreground/50 font-normal">/</span>
            <span className="truncate font-medium">{tabTitles[currentTab]}</span>
          </span>
        </div>

        {/* Right: Search trigger + User Avatar Menu */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenCommandPalette}
            className="flex h-8 w-9 sm:w-52 md:w-64 cursor-pointer items-center justify-center sm:justify-between rounded-lg border border-border bg-surface px-2 sm:px-2.5 text-xs text-subtle-foreground transition-colors hover:border-border-strong hover:text-foreground focus-ring"
            aria-label={t.common.search}
          >
            <div className="flex items-center gap-2 min-w-0">
              <Search className="size-3.5 text-muted-foreground shrink-0" />
              <span className="hidden sm:inline truncate text-muted-foreground">
                {t.nav.searchPlaceholder}
              </span>
            </div>
            <div className="hidden sm:flex items-center gap-1 shrink-0">
              <kbd className="inline-flex h-4 min-w-4 items-center justify-center rounded border border-border bg-surface-raised px-1 font-mono text-[10px] text-muted-foreground">
                Cmd
              </kbd>
              <kbd className="inline-flex h-4 min-w-4 items-center justify-center rounded border border-border bg-surface-raised px-1 font-mono text-[10px] text-muted-foreground">
                K
              </kbd>
            </div>
          </button>

          <div className="relative" ref={userMenuRef}>
            <button
              type="button"
              onClick={() => setIsUserMenuOpen((prev) => !prev)}
              className="focus-ring flex size-8 cursor-pointer items-center justify-center rounded-full bg-primary/15 border border-primary/40 text-primary font-semibold text-xs transition-transform hover:scale-105 active:scale-95"
              aria-label="User menu"
              aria-expanded={isUserMenuOpen}
            >
              {userInitial}
            </button>

            {isUserMenuOpen && (
              <div className="absolute right-0 top-full mt-2 w-64 rounded-2xl border border-border-strong bg-surface-raised shadow-2xl p-2 z-50">
                <div className="flex flex-col gap-0.5 px-3 py-2">
                  <span className="text-sm font-medium text-foreground truncate">{displayName}</span>
                  <span className="truncate text-xs text-muted-foreground">{userEmail}</span>
                </div>

                <div className="h-px bg-border my-1" />

                <button
                  type="button"
                  onClick={() => {
                    setIsUserMenuOpen(false);
                    onSelectTab("settings");
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-foreground hover:bg-foreground/[0.06] transition-colors text-left cursor-pointer"
                >
                  <Settings className="size-4 text-muted-foreground" />
                  <span>{t.nav.settings}</span>
                </button>

                <button
                  type="button"
                  onClick={handleLanguageToggle}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium text-foreground hover:bg-foreground/[0.06] transition-colors text-left cursor-pointer"
                >
                  <span className="flex items-center gap-2.5">
                    <Globe className="size-4 text-muted-foreground" />
                    <span>{t.settings.languageTitle}</span>
                  </span>
                  <span className="font-mono text-[11px] uppercase px-1.5 py-0.5 rounded bg-surface border border-border text-primary">
                    {lang}
                  </span>
                </button>

                <div className="h-px bg-border my-1" />

                <div className="px-3 py-2">
                  <div className="flex items-center justify-between text-[11px] text-muted-foreground mb-1.5 font-medium">
                    <span className="flex items-center gap-1.5">
                      <Palette className="size-3.5 text-primary" />
                      <span>{t.settings.themeTitle}</span>
                    </span>
                    <span className="font-mono text-[10px] text-muted-foreground truncate max-w-[120px]">
                      {t.settings.themes[theme]}
                    </span>
                  </div>
                  <div className="grid grid-cols-6 gap-1.5">
                    {THEMES.map((opt) => {
                      const isActive = theme === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setTheme(opt.id)}
                          title={t.settings.themes[opt.id]}
                          aria-label={t.settings.themes[opt.id]}
                          className={`relative h-6 rounded-lg border flex items-center justify-center transition-transform cursor-pointer hover:scale-105 ${
                            isActive
                              ? "border-primary ring-2 ring-primary/35"
                              : "border-border-strong"
                          }`}
                          style={{ backgroundColor: opt.swatches.bg }}
                        >
                          <span
                            className="size-2.5 rounded-full"
                            style={{ backgroundColor: opt.swatches.primary }}
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="h-px bg-border my-1" />

                <div className="px-3 py-2">
                  <div className="flex items-center justify-between text-[11px] text-muted-foreground mb-1.5 font-medium">
                    <span className="flex items-center gap-1.5">
                      <Type className="size-3.5 text-primary" />
                      <span>{t.settings.textSizeTitle}</span>
                    </span>
                    <span className="font-mono text-[10px] text-primary font-semibold">
                      {scalePercent}%
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-1">
                    {(
                      [
                        { size: "normal" as TextSize, label: "100%" },
                        { size: "comfortable" as TextSize, label: "110%" },
                        { size: "large" as TextSize, label: "120%" },
                        { size: "xlarge" as TextSize, label: "130%" },
                      ]
                    ).map((opt) => (
                      <button
                        key={opt.size}
                        type="button"
                        onClick={() => handleTextSizeChange(opt.size)}
                        className={`py-1 text-[10px] font-mono rounded-lg border transition-all cursor-pointer ${
                          textSize === opt.size
                            ? "bg-primary/20 border-primary/40 text-primary font-semibold"
                            : "bg-surface border-border text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="h-px bg-border my-1" />

                <button
                  type="button"
                  onClick={() => {
                    setIsUserMenuOpen(false);
                    signOut().catch(console.error);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 transition-colors text-left cursor-pointer"
                >
                  <LogOut className="size-4 text-rose-600 dark:text-rose-400" />
                  <span>{t.auth.signOut}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
