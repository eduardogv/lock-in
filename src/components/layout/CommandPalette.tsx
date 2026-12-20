import React, { useState, useEffect, useMemo, useRef } from "react";
import { Search, X, Home, Bookmark, CheckSquare, Calendar, Settings, Plus, ExternalLink } from "lucide-react";
import type { Clip, TabId, Task } from "../../types/database";
import { openExternalUrl } from "../../lib/utils";
import { useTranslation } from "../../i18n/LanguageContext";

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectTab: (tab: TabId) => void;
  onOpenNewTask: () => void;
  onOpenNewClip: () => void;
  onOpenNewEvent: () => void;
  tasks: Task[];
  clips: Clip[];
  onSelectTask: (task: Task) => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  isOpen,
  onClose,
  onSelectTab,
  onOpenNewTask,
  onOpenNewClip,
  onOpenNewEvent,
  tasks,
  clips,
  onSelectTask,
}) => {
  const { t } = useTranslation();
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setQuery("");
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  const navActions = useMemo(
    () => [
      { id: "dashboard" as TabId, label: t.nav.dashboard, icon: Home, shortcut: "D" },
      { id: "clips" as TabId, label: t.nav.clips, icon: Bookmark, shortcut: "B" },
      { id: "tasks" as TabId, label: t.nav.tasks, icon: CheckSquare, shortcut: "T" },
      { id: "calendar" as TabId, label: t.nav.calendar, icon: Calendar, shortcut: "C" },
      { id: "settings" as TabId, label: t.nav.settings, icon: Settings, shortcut: "S" },
    ],
    [t]
  );

  const q = query.trim().toLowerCase();

  const matchedTasks = useMemo(() => {
    if (!q) return [];
    return tasks
      .filter(
        (tsk) =>
          !tsk.parent_id &&
          (tsk.title.toLowerCase().includes(q) ||
            (tsk.description && tsk.description.toLowerCase().includes(q)))
      )
      .slice(0, 5);
  }, [tasks, q]);

  const matchedClips = useMemo(() => {
    if (!q) return [];
    return clips
      .filter(
        (c) =>
          c.title.toLowerCase().includes(q) ||
          (c.host && c.host.toLowerCase().includes(q)) ||
          (c.notes && c.notes.toLowerCase().includes(q))
      )
      .slice(0, 5);
  }, [clips, q]);

  const matchedNav = useMemo(() => {
    if (!q) return navActions;
    return navActions.filter((item) => item.label.toLowerCase().includes(q));
  }, [navActions, q]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 p-4 bg-black/65 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg liquid-lens-raised rounded-2xl border border-border-strong shadow-2xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-border">
          <Search className="size-4 text-muted-foreground shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.nav.commandHint}
            className="flex-1 bg-transparent text-sm text-foreground placeholder:text-subtle-foreground outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-muted-foreground hover:text-foreground cursor-pointer"
            aria-label={t.common.close}
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto p-2 space-y-3">
          {/* Quick Actions */}
          <div>
            <div className="px-2.5 py-1 text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
              {t.nav.quickActions}
            </div>
            <div className="grid grid-cols-3 gap-1.5 px-1">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenNewTask();
                }}
                className="flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl bg-surface hover:bg-surface-raised border border-border text-xs text-foreground transition-colors cursor-pointer"
              >
                <Plus className="size-3.5 text-primary" />
                <span className="truncate">{t.nav.newTask}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenNewClip();
                }}
                className="flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl bg-surface hover:bg-surface-raised border border-border text-xs text-foreground transition-colors cursor-pointer"
              >
                <Plus className="size-3.5 text-primary" />
                <span className="truncate">{t.nav.newClip}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenNewEvent();
                }}
                className="flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl bg-surface hover:bg-surface-raised border border-border text-xs text-foreground transition-colors cursor-pointer"
              >
                <Plus className="size-3.5 text-primary" />
                <span className="truncate">{t.nav.newEvent}</span>
              </button>
            </div>
          </div>

          {/* Navigation */}
          {matchedNav.length > 0 && (
            <div>
              <div className="px-2.5 py-1 text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
                Navigation
              </div>
              {matchedNav.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSelectTab(item.id);
                      onClose();
                    }}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs text-foreground hover:bg-foreground/[0.06] transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="size-4 text-primary" />
                      <span>{item.label}</span>
                    </span>
                    <kbd className="px-1.5 py-0.5 rounded bg-surface border border-border text-[10px] font-mono text-muted-foreground">
                      {item.shortcut}
                    </kbd>
                  </button>
                );
              })}
            </div>
          )}

          {/* Tasks */}
          {matchedTasks.length > 0 && (
            <div>
              <div className="px-2.5 py-1 text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
                {t.nav.tasks}
              </div>
              {matchedTasks.map((tsk) => (
                <button
                  key={tsk.id}
                  type="button"
                  onClick={() => {
                    onSelectTab("tasks");
                    onSelectTask(tsk);
                    onClose();
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-foreground hover:bg-foreground/[0.06] transition-colors text-left cursor-pointer"
                >
                  <CheckSquare className="size-3.5 text-primary shrink-0" />
                  <span className="truncate flex-1">{tsk.title}</span>
                </button>
              ))}
            </div>
          )}

          {/* Clips */}
          {matchedClips.length > 0 && (
            <div>
              <div className="px-2.5 py-1 text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
                {t.nav.clips}
              </div>
              {matchedClips.map((clip) => (
                <button
                  key={clip.id}
                  type="button"
                  onClick={() => {
                    if (!openExternalUrl(clip.url)) {
                      onSelectTab("clips");
                    }
                    onClose();
                  }}
                  className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs text-foreground hover:bg-foreground/[0.06] transition-colors text-left cursor-pointer"
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Bookmark className="size-3.5 text-primary shrink-0" />
                    <span className="truncate">{clip.title}</span>
                  </span>
                  {clip.url && <ExternalLink className="size-3 text-muted-foreground shrink-0" />}
                </button>
              ))}
            </div>
          )}

          {q && matchedNav.length === 0 && matchedTasks.length === 0 && matchedClips.length === 0 && (
            <div className="py-8 text-center text-xs text-muted-foreground">
              {t.nav.noResults}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
