import React, { useState, useMemo } from "react";
import {
  Plus,
  CheckSquare,
  Bookmark,
  Calendar as CalendarIcon,
  ArrowUpRight,
  Check,
  ExternalLink,
  Link as LinkIcon,
} from "lucide-react";
import type { Clip, TabId, Task, TaskStatus } from "../../types/database";
import { useAuth } from "../../context/AuthContext";
import { useTasks, useCreateTask, useUpdateTask } from "../../hooks/useTasks";
import { useClips, useCreateClip, useConvertClipToTask } from "../../hooks/useClips";
import { useCalendarEvents } from "../../hooks/useCalendarEvents";
import { isValidHttpUrl, toLocalDateIso, buildLinkedTaskMap, sanitizeExternalUrl } from "../../lib/utils";
import { useTranslation } from "../../i18n/LanguageContext";

interface DashboardViewProps {
  onNavigateTab: (tab: TabId) => void;
  onOpenTask: (task: Task) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({ onNavigateTab, onOpenTask }) => {
  const { t } = useTranslation();
  const { user, profile } = useAuth();
  const { data: tasks = [] } = useTasks();
  const { data: clips = [] } = useClips();
  const { data: events = [] } = useCalendarEvents();

  const createTask = useCreateTask();
  const updateTask = useUpdateTask();
  const createClip = useCreateClip();
  const convertToTask = useConvertClipToTask();

  const [captureMode, setCaptureMode] = useState<"task" | "clip">("task");
  const [captureInput, setCaptureInput] = useState("");

  const linkedTaskByClipId = useMemo(() => buildLinkedTaskMap(tasks), [tasks]);

  const todayIso = toLocalDateIso(new Date());
  const displayName = profile?.display_name?.trim() || user?.email?.split("@")[0] || "";

  const rootOpenTasks = useMemo(
    () => tasks.filter((item) => !item.parent_id && item.status !== "done"),
    [tasks]
  );

  const dueTodayTasks = useMemo(
    () => rootOpenTasks.filter((item) => item.due_date === todayIso),
    [rootOpenTasks, todayIso]
  );

  const inboxClips = useMemo(
    () => clips.filter((c) => c.kanban_status === "inbox"),
    [clips]
  );

  const todayEvents = useMemo(
    () => events.filter((e) => e.event_date === todayIso),
    [events, todayIso]
  );

  const looksLikeUrl = captureMode === "task" && isValidHttpUrl(captureInput);

  const handleQuickCapture = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = captureInput.trim();
    if (!trimmed) return;

    setCaptureInput("");
    if (captureMode === "clip") {
      await createClip.mutateAsync({
        kind: "url",
        url: trimmed,
        kanban_status: "inbox",
      });
    } else {
      await createTask.mutateAsync({
        title: trimmed,
        status: "todo",
      });
    }
  };

  const handleToggleTask = (task: Task) => {
    const nextStatus: TaskStatus = task.status === "done" ? "todo" : "done";
    updateTask.mutate({ id: task.id, status: nextStatus });
  };

  const handleConvert = async (clip: Clip) => {
    await convertToTask.mutateAsync(clip);
  };

  return (
    <div className="space-y-6">
      {/* Greeting */}
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          {t.dashboard.greeting}
          {displayName ? `, ${displayName}` : ""}
        </h1>
        <p className="text-xs text-muted-foreground">{t.dashboard.subtitle}</p>
      </div>

      {/* Quick Capture Bar */}
      <div className="liquid-lens-raised rounded-2xl p-3 sm:p-4 space-y-2.5">
        <div className="flex items-center gap-2">
          <div className="inline-flex p-1 rounded-xl bg-surface-sunken border border-border text-xs">
            <button
              type="button"
              onClick={() => setCaptureMode("task")}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                captureMode === "task"
                  ? "bg-surface-raised text-foreground font-semibold"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <CheckSquare className="size-3.5 text-primary" />
              <span>{t.dashboard.modeTask}</span>
            </button>
            <button
              type="button"
              onClick={() => setCaptureMode("clip")}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                captureMode === "clip"
                  ? "bg-surface-raised text-foreground font-semibold"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Bookmark className="size-3.5 text-primary" />
              <span>{t.dashboard.modeClip}</span>
            </button>
          </div>

          {looksLikeUrl && (
            <button
              type="button"
              onClick={() => setCaptureMode("clip")}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-primary/15 border border-primary/30 text-xs text-primary cursor-pointer"
            >
              <LinkIcon className="size-3" />
              <span>{t.dashboard.captureHintUrl}</span>
            </button>
          )}
        </div>

        <form onSubmit={handleQuickCapture} className="flex items-center gap-2">
          <input
            type={captureMode === "clip" ? "url" : "text"}
            value={captureInput}
            onChange={(e) => setCaptureInput(e.target.value)}
            placeholder={
              captureMode === "clip"
                ? t.dashboard.quickCapturePlaceholderClip
                : t.dashboard.quickCapturePlaceholderTask
            }
            className="flex-1 px-3.5 py-2.5 rounded-xl bg-background border border-border text-sm text-foreground placeholder:text-subtle-foreground outline-none focus:border-primary/60"
          />
          <button
            type="submit"
            disabled={!captureInput.trim()}
            className="px-4 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-primary-foreground text-xs font-semibold flex items-center gap-1.5 disabled:opacity-50 cursor-pointer shrink-0"
          >
            <Plus className="size-4" />
            <span className="hidden sm:inline">{t.dashboard.captureButton}</span>
          </button>
        </form>
      </div>

      {/* 4 Summary Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={() => onNavigateTab("tasks")}
          className="liquid-lens rounded-2xl p-4 text-left hover:border-border-strong transition-colors cursor-pointer"
        >
          <span className="text-2xs font-mono text-muted-foreground uppercase">
            {t.dashboard.statsOpenTasks}
          </span>
          <div className="mt-1 text-2xl font-bold text-foreground tabular-nums">
            {rootOpenTasks.length}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab("tasks")}
          className="liquid-lens rounded-2xl p-4 text-left hover:border-border-strong transition-colors cursor-pointer"
        >
          <span className="text-2xs font-mono text-muted-foreground uppercase">
            {t.dashboard.statsDueToday}
          </span>
          <div className="mt-1 text-2xl font-bold text-primary tabular-nums">
            {dueTodayTasks.length}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab("clips")}
          className="liquid-lens rounded-2xl p-4 text-left hover:border-border-strong transition-colors cursor-pointer"
        >
          <span className="text-2xs font-mono text-muted-foreground uppercase">
            {t.dashboard.statsInboxClips}
          </span>
          <div className="mt-1 text-2xl font-bold text-foreground tabular-nums">
            {inboxClips.length}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab("calendar")}
          className="liquid-lens rounded-2xl p-4 text-left hover:border-border-strong transition-colors cursor-pointer"
        >
          <span className="text-2xs font-mono text-muted-foreground uppercase">
            {t.dashboard.statsTodayEvents}
          </span>
          <div className="mt-1 text-2xl font-bold text-foreground tabular-nums">
            {todayEvents.length}
          </div>
        </button>
      </div>

      {/* 3 Quick-Access Widgets */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Tasks Widget */}
        <div className="liquid-lens rounded-2xl p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckSquare className="size-4 text-primary" />
              <h2 className="text-sm font-semibold text-foreground">
                {t.dashboard.widgetTasksTitle}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab("tasks")}
              className="text-xs text-primary hover:text-primary-hover flex items-center gap-1 cursor-pointer"
            >
              <span>{t.dashboard.viewAll}</span>
              <ArrowUpRight className="size-3.5" />
            </button>
          </div>

          {rootOpenTasks.length === 0 ? (
            <p className="py-8 text-center text-xs text-muted-foreground">
              {t.dashboard.noTasksToday}
            </p>
          ) : (
            <div className="space-y-1.5">
              {rootOpenTasks.slice(0, 6).map((task) => (
                <div
                  key={task.id}
                  onClick={() => onOpenTask(task)}
                  className="flex items-center gap-2.5 p-2 rounded-xl hover:bg-surface-raised/60 transition-colors cursor-pointer"
                >
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleToggleTask(task);
                    }}
                    className="size-4 rounded-full border border-muted-foreground/50 hover:border-primary shrink-0 cursor-pointer"
                    aria-label="Complete task"
                  />
                  <span className="text-xs text-foreground truncate flex-1">{task.title}</span>
                  {task.due_date && (
                    <span className="text-[10px] font-mono text-muted-foreground shrink-0">
                      {task.due_date}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Clips Inbox Widget */}
        <div className="liquid-lens rounded-2xl p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bookmark className="size-4 text-primary" />
              <h2 className="text-sm font-semibold text-foreground">
                {t.dashboard.widgetClipsTitle}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab("clips")}
              className="text-xs text-primary hover:text-primary-hover flex items-center gap-1 cursor-pointer"
            >
              <span>{t.dashboard.viewAll}</span>
              <ArrowUpRight className="size-3.5" />
            </button>
          </div>

          {inboxClips.length === 0 ? (
            <p className="py-8 text-center text-xs text-muted-foreground">
              {t.dashboard.noInboxClips}
            </p>
          ) : (
            <div className="space-y-2">
              {inboxClips.slice(0, 5).map((clip) => {
                const linkedTask = linkedTaskByClipId.get(clip.id);
                const safeUrl = sanitizeExternalUrl(clip.url);
                return (
                  <div
                    key={clip.id}
                    className="p-2.5 rounded-xl bg-surface/60 border border-border flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium text-foreground truncate">{clip.title}</p>
                      <p className="text-[10px] font-mono text-muted-foreground truncate">
                        {clip.host || clip.kind}
                      </p>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {linkedTask ? (
                        <button
                          type="button"
                          onClick={() => onOpenTask(linkedTask)}
                          className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                            linkedTask.status === "done"
                              ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400/80 hover:bg-emerald-500/20"
                              : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/25"
                          }`}
                          title={t.clips.actions.openLinkedTask}
                        >
                          <Check className="size-3.5" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleConvert(clip)}
                          className="p-1.5 rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors cursor-pointer"
                          title={t.clips.actions.convertToTask}
                        >
                          <CheckSquare className="size-3.5" />
                        </button>
                      )}

                      {safeUrl && (
                        <a
                          href={safeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-foreground/[0.06] cursor-pointer"
                          title={t.clips.actions.openLink}
                        >
                          <ExternalLink className="size-3.5" />
                        </a>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Today's Calendar Widget */}
        <div className="liquid-lens rounded-2xl p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CalendarIcon className="size-4 text-primary" />
              <h2 className="text-sm font-semibold text-foreground">
                {t.dashboard.widgetCalendarTitle}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab("calendar")}
              className="text-xs text-primary hover:text-primary-hover flex items-center gap-1 cursor-pointer"
            >
              <span>{t.dashboard.viewAll}</span>
              <ArrowUpRight className="size-3.5" />
            </button>
          </div>

          {todayEvents.length === 0 && dueTodayTasks.length === 0 ? (
            <p className="py-8 text-center text-xs text-muted-foreground">
              {t.dashboard.noEventsToday}
            </p>
          ) : (
            <div className="space-y-2">
              {todayEvents.map((ev) => (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() => onNavigateTab("calendar")}
                  className="w-full text-left p-2.5 rounded-xl bg-primary/10 border border-primary/30 flex items-center justify-between gap-2 cursor-pointer"
                >
                  <span className="text-xs font-medium text-foreground truncate">{ev.title}</span>
                  <span className="text-[10px] font-mono text-muted-foreground shrink-0">
                    {ev.all_day
                      ? t.calendar.allDay
                      : ev.start_at
                      ? new Date(ev.start_at).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })
                      : ""}
                  </span>
                </button>
              ))}

              {dueTodayTasks.map((tsk) => (
                <button
                  key={tsk.id}
                  type="button"
                  onClick={() => onOpenTask(tsk)}
                  className="w-full text-left p-2.5 rounded-xl bg-surface border border-border flex items-center gap-2 cursor-pointer"
                >
                  <CheckSquare className="size-3.5 text-primary shrink-0" />
                  <span className="text-xs text-foreground truncate">{tsk.title}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
