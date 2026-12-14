import React from "react";
import { Home, Bookmark, CheckSquare, Calendar, Settings } from "lucide-react";
import type { TabId } from "../../types/database";
import { useTranslation } from "../../i18n/LanguageContext";

interface NavProps {
  currentTab: TabId;
  onSelectTab: (tab: TabId) => void;
}

const NAV_ITEMS: { id: TabId; icon: React.FC<{ className?: string }>; shortcut: string }[] = [
  { id: "dashboard", icon: Home, shortcut: "D" },
  { id: "clips", icon: Bookmark, shortcut: "B" },
  { id: "tasks", icon: CheckSquare, shortcut: "T" },
  { id: "calendar", icon: Calendar, shortcut: "C" },
  { id: "settings", icon: Settings, shortcut: "S" },
];

export const DesktopDock: React.FC<NavProps> = ({ currentTab, onSelectTab }) => {
  const { t } = useTranslation();

  const labels: Record<TabId, string> = {
    dashboard: t.nav.dashboard,
    clips: t.nav.clips,
    tasks: t.nav.tasks,
    calendar: t.nav.calendar,
    settings: t.nav.settings,
  };

  return (
    <nav
      aria-label="Primary"
      className="hidden md:flex fixed bottom-5 left-1/2 -translate-x-1/2 z-40 items-center gap-1 p-1.5 rounded-2xl liquid-lens-raised shadow-dock"
    >
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const isActive = currentTab === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelectTab(item.id)}
            title={`${labels[item.id]} (${item.shortcut})`}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium transition-all cursor-pointer ${
              isActive
                ? "bg-primary/20 text-foreground border border-primary/40 shadow-sm"
                : "text-muted-foreground hover:text-foreground hover:bg-foreground/[0.06] border border-transparent"
            }`}
          >
            <Icon className={`size-4 ${isActive ? "text-primary" : ""}`} />
            <span>{labels[item.id]}</span>
          </button>
        );
      })}
    </nav>
  );
};

export const MobileBottomNav: React.FC<NavProps> = ({ currentTab, onSelectTab }) => {
  const { t } = useTranslation();

  const labels: Record<TabId, string> = {
    dashboard: t.nav.dashboard,
    clips: t.nav.clips,
    tasks: t.nav.tasks,
    calendar: t.nav.calendar,
    settings: t.nav.settings,
  };

  return (
    <nav
      aria-label="Mobile Navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 liquid-lens-raised border-t border-border pb-safe"
    >
      <div className="grid grid-cols-5 h-14">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = currentTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`flex flex-col items-center justify-center gap-1 text-[10px] font-medium transition-colors cursor-pointer ${
                isActive ? "text-primary" : "text-muted-foreground active:text-foreground"
              }`}
            >
              <Icon className="size-4" />
              <span className="truncate max-w-[64px]">{labels[item.id]}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
