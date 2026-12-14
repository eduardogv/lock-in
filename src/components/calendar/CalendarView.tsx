import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  Calendar as CalendarIcon,
  CalendarRange,
  Columns3,
  Square,
  List,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Plus,
  MapPin,
  Video,
} from "lucide-react";
import type { CalendarEvent, EventTone, Task, TaskStatus } from "../../types/database";
import {
  useCalendarEvents,
  useCreateCalendarEvent,
  useUpdateCalendarEvent,
  useDeleteCalendarEvent,
} from "../../hooks/useCalendarEvents";
import { useTasks, useUpdateTask } from "../../hooks/useTasks";
import { toLocalDateIso } from "../../lib/utils";
import { isSameDay, getMondayWeekDays, getMonthGrid42 } from "../../lib/calendarUtils";
import { useTranslation } from "../../i18n/LanguageContext";
import { EventModal, EVENT_TONES } from "./EventModal";

export type CalendarViewMode = "month" | "week" | "day" | "schedule";

const HOUR_START = 6;
const HOUR_HEIGHT = 48;
const TOTAL_HOURS = 17;
const TOTAL_GRID_HEIGHT = TOTAL_HOURS * HOUR_HEIGHT;

const WEEKDAY_LABELS_EN = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];
const WEEKDAY_LABELS_ES = ["LUN", "MAR", "MIE", "JUE", "VIE", "SAB", "DOM"];

interface CalendarViewProps {
  externalCreateTrigger?: number;
}

export const CalendarView: React.FC<CalendarViewProps> = ({ externalCreateTrigger }) => {
  const { t, lang } = useTranslation();
  const isEs = lang === "es";

  const { data: events = [] } = useCalendarEvents();
  const { data: tasks = [] } = useTasks();
  const createEvent = useCreateCalendarEvent();
  const updateEvent = useUpdateCalendarEvent();
  const deleteEvent = useDeleteCalendarEvent();
  const updateTask = useUpdateTask();

  const [currentDate, setCurrentDate] = useState(() => new Date());
  const [selectedDate, setSelectedDate] = useState(() => new Date());
  const [viewMode, setViewMode] = useState<CalendarViewMode>(() => {
    try {
      const saved = localStorage.getItem("lockin_calendar_view");
      if (saved === "month" || saved === "week" || saved === "day" || saved === "schedule") {
        return saved;
      }
    } catch {
      // Ignore storage errors
    }
    return typeof window !== "undefined" && window.matchMedia("(min-width: 768px)").matches
      ? "week"
      : "schedule";
  });

  const [showTasks, setShowTasks] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem("lockin_calendar_show_tasks");
      return saved !== null ? saved === "true" : true;
    } catch {
      return true;
    }
  });

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);
  const [defaultModalDate, setDefaultModalDate] = useState("");
  const [defaultModalStartTime, setDefaultModalStartTime] = useState<string | undefined>(undefined);

  const weekScrollRef = useRef<HTMLDivElement>(null);
  const dayScrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (externalCreateTrigger && externalCreateTrigger > 0) {
      openCreateModalForSlot(selectedDate);
    }
  }, [externalCreateTrigger]);

  const handleSelectViewMode = (mode: CalendarViewMode) => {
    setViewMode(mode);
    try {
      localStorage.setItem("lockin_calendar_view", mode);
    } catch {
      // Ignore storage errors
    }
  };

  const handleToggleShowTasks = () => {
    const next = !showTasks;
    setShowTasks(next);
    try {
      localStorage.setItem("lockin_calendar_show_tasks", String(next));
    } catch {
      // Ignore storage errors
    }
  };

  const weekDays = useMemo(() => getMondayWeekDays(currentDate), [currentDate]);

  useEffect(() => {
    const now = new Date();
    const currentY = (now.getHours() - HOUR_START + now.getMinutes() / 60) * HOUR_HEIGHT;
    const targetScroll = Math.max(0, currentY - 96);

    if (viewMode === "week" && weekScrollRef.current) {
      weekScrollRef.current.scrollTop = targetScroll;
    } else if (viewMode === "day" && dayScrollRef.current) {
      dayScrollRef.current.scrollTop = targetScroll;
    }
  }, [viewMode, currentDate]);

  const todayIso = toLocalDateIso(new Date());
  const selectedDateIso = toLocalDateIso(selectedDate);

  const monthCells = useMemo(
    () => getMonthGrid42(currentDate, todayIso, selectedDateIso),
    [currentDate, todayIso, selectedDateIso]
  );

  const itemsByDate = useMemo(() => {
    const map = new Map<string, { events: CalendarEvent[]; tasks: Task[] }>();

    events.forEach((ev) => {
      const dateKey = ev.event_date;
      if (!dateKey) return;
      if (!map.has(dateKey)) map.set(dateKey, { events: [], tasks: [] });
      map.get(dateKey)!.events.push(ev);
    });

    if (showTasks) {
      tasks.forEach((tsk) => {
        if (!tsk.parent_id && tsk.due_date) {
          const dateKey = tsk.due_date;
          if (!map.has(dateKey)) map.set(dateKey, { events: [], tasks: [] });
          map.get(dateKey)!.tasks.push(tsk);
        }
      });
    }

    return map;
  }, [events, tasks, showTasks]);

  const selectedDayItems = itemsByDate.get(selectedDateIso) || { events: [], tasks: [] };

  const headerTitle = useMemo(() => {
    const locale = isEs ? "es-ES" : "en-US";
    if (viewMode === "day") {
      return selectedDate.toLocaleDateString(locale, {
        weekday: "long",
        month: "long",
        day: "numeric",
      });
    }
    if (viewMode === "week") {
      const mid = weekDays[3] || currentDate;
      return mid.toLocaleDateString(locale, { month: "long", year: "numeric" });
    }
    return currentDate.toLocaleDateString(locale, { month: "long", year: "numeric" });
  }, [currentDate, selectedDate, viewMode, weekDays, isEs]);

  const handlePrev = () => {
    const d = new Date(currentDate);
    if (viewMode === "month") d.setMonth(d.getMonth() - 1);
    else if (viewMode === "week") d.setDate(d.getDate() - 7);
    else if (viewMode === "day") {
      d.setDate(d.getDate() - 1);
      setSelectedDate(d);
    } else {
      d.setDate(d.getDate() - 30);
    }
    setCurrentDate(d);
  };

  const handleNext = () => {
    const d = new Date(currentDate);
    if (viewMode === "month") d.setMonth(d.getMonth() + 1);
    else if (viewMode === "week") d.setDate(d.getDate() + 7);
    else if (viewMode === "day") {
      d.setDate(d.getDate() + 1);
      setSelectedDate(d);
    } else {
      d.setDate(d.getDate() + 30);
    }
    setCurrentDate(d);
  };

  const handleToday = () => {
    const now = new Date();
    setCurrentDate(now);
    setSelectedDate(now);
  };

  const openCreateModalForSlot = (date: Date, hour?: number) => {
    setSelectedDate(date);
    setDefaultModalDate(toLocalDateIso(date));
    setDefaultModalStartTime(hour !== undefined ? `${String(hour).padStart(2, "0")}:00` : undefined);
    setEditingEvent(null);
    setIsModalOpen(true);
  };

  const handleSaveEvent = async (data: {
    id?: string;
    title: string;
    event_date: string;
    all_day: boolean;
    start_at: string | null;
    end_at: string | null;
    tone: EventTone;
    location: string | null;
    notes: string | null;
  }) => {
    if (data.id) {
      await updateEvent.mutateAsync({ id: data.id, ...data });
    } else {
      await createEvent.mutateAsync(data);
    }
  };

  const handleToggleTaskStatus = (task: Task) => {
    const nextStatus: TaskStatus = task.status === "done" ? "todo" : "done";
    updateTask.mutate({ id: task.id, status: nextStatus });
  };

  const getToneConfig = (toneId: EventTone) =>
    EVENT_TONES.find((item) => item.id === toneId) || EVENT_TONES[0];

  const scheduleDays = useMemo(() => {
    const start = new Date(currentDate);
    start.setHours(0, 0, 0, 0);
    const list: { date: Date; iso: string; events: CalendarEvent[]; tasks: Task[] }[] = [];
    for (let i = 0; i < 30; i++) {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      const iso = toLocalDateIso(d);
      const dayItems = itemsByDate.get(iso);
      if (dayItems && (dayItems.events.length > 0 || dayItems.tasks.length > 0)) {
        list.push({ date: d, iso, events: dayItems.events, tasks: dayItems.tasks });
      }
    }
    return list;
  }, [currentDate, itemsByDate]);

  const now = new Date();
  const currentMinutesY = (now.getHours() - HOUR_START + now.getMinutes() / 60) * HOUR_HEIGHT;
  const weekdayHeaders = isEs ? WEEKDAY_LABELS_ES : WEEKDAY_LABELS_EN;
  const locale = isEs ? "es-ES" : "en-US";

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-surface-raised border border-border flex items-center justify-center shadow-sm">
            <CalendarIcon className="size-5 text-primary" />
          </div>
          <div>
            <h2 className="text-xl font-bold tracking-tight text-foreground">{t.calendar.title}</h2>
            <p className="text-xs text-muted-foreground">{t.calendar.subtitle}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleToggleShowTasks}
            className={`px-3 py-1.5 rounded-xl border text-xs font-medium transition-colors flex items-center gap-1.5 cursor-pointer ${
              showTasks
                ? "bg-surface border-border text-primary hover:bg-foreground/[0.06]"
                : "bg-surface/50 border-dashed border-border text-muted-foreground hover:text-foreground"
            }`}
          >
            {showTasks ? (
              <CheckSquare className="size-3.5 text-primary" />
            ) : (
              <Square className="size-3.5 text-muted-foreground" />
            )}
            <span>{showTasks ? t.calendar.hideTasks : t.calendar.showTasks}</span>
          </button>

          <button
            type="button"
            onClick={() => openCreateModalForSlot(selectedDate)}
            className="px-3.5 py-1.5 rounded-xl bg-primary text-primary-foreground font-semibold hover:bg-primary-hover transition-colors flex items-center gap-1.5 shadow-sm cursor-pointer text-xs"
          >
            <Plus className="size-3.5 stroke-[2.5]" />
            <span>{t.calendar.newEvent}</span>
          </button>
        </div>
      </div>

      {/* Period Nav & View Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h3 className="text-base font-semibold text-foreground capitalize mr-2 min-w-36">
            {headerTitle}
          </h3>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handlePrev}
              className="p-1.5 rounded-lg border border-border bg-surface text-muted-foreground hover:text-foreground cursor-pointer"
              aria-label="Previous"
            >
              <ChevronLeft className="size-4" />
            </button>
            <button
              type="button"
              onClick={handleToday}
              className="px-2.5 py-1 rounded-lg border border-border bg-surface text-xs font-medium text-foreground hover:bg-foreground/[0.06] cursor-pointer"
            >
              {t.calendar.today}
            </button>
            <button
              type="button"
              onClick={handleNext}
              className="p-1.5 rounded-lg border border-border bg-surface text-muted-foreground hover:text-foreground cursor-pointer"
              aria-label="Next"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>
        </div>

        <div className="inline-flex h-9 items-center overflow-x-auto rounded-lg border border-border bg-surface-sunken p-0.5 select-none">
          {[
            { id: "month" as CalendarViewMode, label: t.calendar.views.month, icon: CalendarRange },
            { id: "week" as CalendarViewMode, label: t.calendar.views.week, icon: Columns3 },
            { id: "day" as CalendarViewMode, label: t.calendar.views.day, icon: Square },
            { id: "schedule" as CalendarViewMode, label: t.calendar.views.schedule, icon: List },
          ].map((item) => {
            const Icon = item.icon;
            const isActive = viewMode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectViewMode(item.id)}
                className={`flex h-full shrink-0 cursor-pointer items-center gap-1.5 rounded-[5px] px-2.5 text-xs font-medium transition-colors ${
                  isActive
                    ? "border border-border-strong bg-surface-raised text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground border border-transparent"
                }`}
              >
                <Icon className="size-3.5 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 1. WEEK VIEW */}
      {viewMode === "week" && (
        <div className="w-full liquid-lens-raised rounded-2xl border border-border overflow-x-auto">
          <div className="min-w-[680px]">
            <div
              className="grid border-b border-border bg-surface-sunken/40"
              style={{ gridTemplateColumns: "2.75rem repeat(7, minmax(0, 1fr))" }}
            >
              <div />
              {weekDays.map((day) => {
                const iso = toLocalDateIso(day);
                const isToday = isSameDay(day, now);
                const dayItems = itemsByDate.get(iso);
                const allDayEvents = dayItems?.events.filter((e) => e.all_day) || [];
                const untimedTasks = dayItems?.tasks.filter((tsk) => !tsk.due_time) || [];

                return (
                  <div key={iso} className="min-w-0 border-l border-border px-1 py-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedDate(day);
                        setCurrentDate(day);
                        handleSelectViewMode("day");
                      }}
                      className="flex w-full cursor-pointer flex-col items-center gap-0.5 text-xs sm:flex-row sm:justify-center sm:gap-1.5"
                    >
                      <span className="text-2xs font-mono text-muted-foreground uppercase">
                        {day.toLocaleDateString(locale, { weekday: "short" })}
                      </span>
                      <span
                        className={`grid size-6 place-items-center rounded-full text-xs font-semibold tabular-nums ${
                          isToday ? "bg-primary text-primary-foreground font-bold" : "text-foreground"
                        }`}
                      >
                        {day.getDate()}
                      </span>
                    </button>

                    {allDayEvents.map((ev) => {
                      const toneCfg = getToneConfig(ev.tone);
                      return (
                        <button
                          key={ev.id}
                          type="button"
                          onClick={() => {
                            setEditingEvent(ev);
                            setIsModalOpen(true);
                          }}
                          className={`mt-1 block w-full truncate rounded px-1.5 py-0.5 text-left text-2xs font-medium border cursor-pointer ${toneCfg.bg} ${toneCfg.text} ${toneCfg.border}`}
                        >
                          {ev.title}
                        </button>
                      );
                    })}

                    {untimedTasks.map((tsk) => (
                      <button
                        key={tsk.id}
                        type="button"
                        onClick={() => handleToggleTaskStatus(tsk)}
                        className={`mt-1 w-full truncate rounded px-1.5 py-0.5 text-2xs border flex items-center gap-1 cursor-pointer ${
                          tsk.status === "done"
                            ? "bg-surface/50 text-muted-foreground line-through border-border"
                            : "bg-surface-raised border-border text-foreground"
                        }`}
                      >
                        {tsk.status === "done" ? (
                          <CheckSquare className="size-2.5 text-emerald-400 shrink-0" />
                        ) : (
                          <Square className="size-2.5 text-muted-foreground shrink-0" />
                        )}
                        <span className="truncate">{tsk.title}</span>
                      </button>
                    ))}
                  </div>
                );
              })}
            </div>

            <div ref={weekScrollRef} className="max-h-[calc(100dvh-20rem)] overflow-y-auto">
              <div
                className="relative grid"
                style={{
                  gridTemplateColumns: "2.75rem repeat(7, minmax(0, 1fr))",
                  height: TOTAL_GRID_HEIGHT,
                }}
              >
                <div>
                  {Array.from({ length: TOTAL_HOURS }, (_, idx) => (
                    <div
                      key={idx}
                      className="relative text-right text-2xs text-muted-foreground/60 tabular-nums select-none"
                      style={{ height: HOUR_HEIGHT }}
                    >
                      <span className="absolute -top-2 right-1.5">
                        {idx === 0 ? "" : `${String(HOUR_START + idx).padStart(2, "0")}h`}
                      </span>
                    </div>
                  ))}
                </div>

                {weekDays.map((day) => {
                  const iso = toLocalDateIso(day);
                  const isToday = isSameDay(day, now);
                  const dayItems = itemsByDate.get(iso);
                  const timedEvents =
                    dayItems?.events.filter((e) => !e.all_day && e.start_at) || [];
                  const timedTasks = dayItems?.tasks.filter((tsk) => Boolean(tsk.due_time)) || [];

                  return (
                    <div key={iso} className="relative min-w-0 border-l border-border">
                      {Array.from({ length: TOTAL_HOURS }, (_, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => openCreateModalForSlot(day, HOUR_START + idx)}
                          className="block w-full cursor-pointer border-b border-border/50 hover:bg-foreground/[0.04]"
                          style={{ height: HOUR_HEIGHT }}
                          aria-label={`Add event at ${HOUR_START + idx}:00`}
                        />
                      ))}

                      {timedEvents.map((ev) => {
                        const startDate = new Date(ev.start_at!);
                        const endDate = ev.end_at
                          ? new Date(ev.end_at)
                          : new Date(startDate.getTime() + 3600000);
                        const top = Math.max(
                          0,
                          (startDate.getHours() - HOUR_START + startDate.getMinutes() / 60) *
                            HOUR_HEIGHT
                        );
                        const durationHours = Math.max(
                          0.5,
                          (endDate.getTime() - startDate.getTime()) / 3600000
                        );
                        const height = Math.max(22, durationHours * HOUR_HEIGHT - 2);
                        const toneCfg = getToneConfig(ev.tone);
                        const isMeet = ev.location?.includes("meet.google.com");

                        return (
                          <button
                            key={ev.id}
                            type="button"
                            onClick={() => {
                              setEditingEvent(ev);
                              setIsModalOpen(true);
                            }}
                            className={`absolute inset-x-1 cursor-pointer overflow-hidden rounded-md border px-1.5 py-1 text-left text-2xs z-[2] ${toneCfg.bg} ${toneCfg.text} ${toneCfg.border}`}
                            style={{ top, height }}
                          >
                            <div className="flex items-center gap-1 truncate font-medium">
                              {isMeet && <Video className="size-3 shrink-0" />}
                              <span className="truncate">{ev.title}</span>
                            </div>
                          </button>
                        );
                      })}

                      {timedTasks.map((tsk) => {
                        const [th, tm] = (tsk.due_time || "09:00").split(":").map(Number);
                        const top = Math.min(
                          Math.max(0, (th - HOUR_START + (tm || 0) / 60) * HOUR_HEIGHT),
                          TOTAL_GRID_HEIGHT - 24
                        );
                        return (
                          <button
                            key={tsk.id}
                            type="button"
                            onClick={() => handleToggleTaskStatus(tsk)}
                            className="absolute inset-x-1 z-[3] rounded-md border border-dashed border-primary/40 bg-surface/90 px-1.5 py-1 text-xs flex items-center gap-1.5 cursor-pointer"
                            style={{ top }}
                          >
                            {tsk.status === "done" ? (
                              <CheckSquare className="size-3 text-emerald-400 shrink-0" />
                            ) : (
                              <Square className="size-3 text-muted-foreground shrink-0" />
                            )}
                            <span
                              className={`truncate text-2xs ${
                                tsk.status === "done"
                                  ? "line-through text-muted-foreground"
                                  : "text-foreground"
                              }`}
                            >
                              {tsk.title}
                            </span>
                          </button>
                        );
                      })}

                      {isToday && currentMinutesY > 0 && currentMinutesY < TOTAL_GRID_HEIGHT && (
                        <div
                          className="pointer-events-none absolute inset-x-0 z-10 flex items-center"
                          style={{ top: currentMinutesY }}
                        >
                          <span className="-ml-1 size-2 rounded-full bg-red-500" />
                          <span className="h-px flex-1 bg-red-500" />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. MONTH VIEW */}
      {viewMode === "month" && (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem] items-start">
          <div className="overflow-hidden rounded-2xl border border-border liquid-lens-raised">
            <div className="grid grid-cols-7 border-b border-border text-center bg-surface-sunken/40">
              {weekdayHeaders.map((day) => (
                <div
                  key={day}
                  className="py-2.5 text-2xs font-mono uppercase tracking-wider text-muted-foreground font-semibold"
                >
                  {day}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7">
              {monthCells.map((cell) => {
                const dayItems = itemsByDate.get(cell.iso);
                return (
                  <button
                    key={cell.iso}
                    type="button"
                    onClick={() => setSelectedDate(cell.date)}
                    className={`min-h-[68px] sm:min-h-[96px] p-1.5 sm:p-2 border-r border-b border-border/60 flex flex-col justify-between text-left transition-colors cursor-pointer ${
                      cell.isSelected ? "bg-primary/15" : "hover:bg-foreground/[0.04]"
                    } ${!cell.isCurrentMonth ? "opacity-35" : ""}`}
                  >
                    <span
                      className={`text-xs font-mono ${
                        cell.isToday
                          ? "size-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold"
                          : cell.isSelected
                          ? "text-primary font-bold"
                          : "text-foreground"
                      }`}
                    >
                      {cell.date.getDate()}
                    </span>

                    <div className="space-y-1 mt-1 w-full overflow-hidden">
                      {dayItems?.events.slice(0, 2).map((ev) => {
                        const toneCfg = getToneConfig(ev.tone);
                        return (
                          <div
                            key={ev.id}
                            className={`truncate px-1 py-0.5 rounded text-[10px] font-medium border ${toneCfg.bg} ${toneCfg.text} ${toneCfg.border}`}
                          >
                            {ev.title}
                          </div>
                        );
                      })}
                      {dayItems?.tasks.slice(0, 1).map((tsk) => (
                        <div
                          key={tsk.id}
                          className="truncate px-1 py-0.5 rounded text-[10px] font-mono bg-surface-raised border border-border text-muted-foreground"
                        >
                          {tsk.title}
                        </div>
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Selected Day Panel */}
          <div className="w-full liquid-lens-raised rounded-2xl border border-border p-4 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <h4 className="text-sm font-semibold text-foreground capitalize">
                {selectedDate.toLocaleDateString(locale, {
                  weekday: "long",
                  month: "long",
                  day: "numeric",
                })}
              </h4>
              <button
                type="button"
                onClick={() => openCreateModalForSlot(selectedDate)}
                className="text-xs text-primary hover:text-primary-hover font-medium flex items-center gap-1 cursor-pointer"
              >
                <Plus className="size-3.5" />
                <span>{t.calendar.addEvent}</span>
              </button>
            </div>

            {selectedDayItems.events.length === 0 && selectedDayItems.tasks.length === 0 ? (
              <p className="py-10 text-center text-xs text-muted-foreground">
                {t.calendar.noEventsDay}
              </p>
            ) : (
              <div className="space-y-2.5">
                {selectedDayItems.events.map((ev) => {
                  const toneCfg = getToneConfig(ev.tone);
                  return (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => {
                        setEditingEvent(ev);
                        setIsModalOpen(true);
                      }}
                      className={`w-full text-left p-3 rounded-xl border space-y-1 cursor-pointer ${toneCfg.bg} ${toneCfg.border}`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className={`text-xs font-semibold ${toneCfg.text}`}>{ev.title}</span>
                        <span className="text-[10px] font-mono text-muted-foreground">
                          {ev.all_day
                            ? t.calendar.allDay
                            : ev.start_at
                            ? new Date(ev.start_at).toLocaleTimeString([], {
                                hour: "2-digit",
                                minute: "2-digit",
                              })
                            : ""}
                        </span>
                      </div>
                      {ev.location && (
                        <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
                          <MapPin className="size-3" />
                          <span className="truncate">{ev.location}</span>
                        </div>
                      )}
                    </button>
                  );
                })}

                {selectedDayItems.tasks.map((tsk) => (
                  <button
                    key={tsk.id}
                    type="button"
                    onClick={() => handleToggleTaskStatus(tsk)}
                    className="w-full text-left p-2.5 rounded-xl bg-surface border border-border flex items-center gap-2.5 cursor-pointer"
                  >
                    {tsk.status === "done" ? (
                      <CheckSquare className="size-4 text-emerald-400 shrink-0" />
                    ) : (
                      <Square className="size-4 text-muted-foreground shrink-0" />
                    )}
                    <span
                      className={`text-xs truncate ${
                        tsk.status === "done" ? "line-through text-muted-foreground" : "text-foreground"
                      }`}
                    >
                      {tsk.title}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 3. DAY VIEW */}
      {viewMode === "day" && (
        <div className="liquid-lens-raised rounded-2xl border border-border overflow-hidden">
          <div className="p-3 border-b border-border bg-surface-sunken/40 space-y-1.5">
            {selectedDayItems.events
              .filter((e) => e.all_day)
              .map((ev) => {
                const toneCfg = getToneConfig(ev.tone);
                return (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => {
                      setEditingEvent(ev);
                      setIsModalOpen(true);
                    }}
                    className={`w-full text-left px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${toneCfg.bg} ${toneCfg.text} ${toneCfg.border}`}
                  >
                    {ev.title} ({t.calendar.allDay})
                  </button>
                );
              })}

            {selectedDayItems.tasks
              .filter((tsk) => !tsk.due_time)
              .map((tsk) => (
                <button
                  key={tsk.id}
                  type="button"
                  onClick={() => handleToggleTaskStatus(tsk)}
                  className="w-full text-left px-3 py-1.5 rounded-lg text-xs bg-surface border border-border flex items-center gap-2 cursor-pointer"
                >
                  {tsk.status === "done" ? (
                    <CheckSquare className="size-3.5 text-emerald-400" />
                  ) : (
                    <Square className="size-3.5 text-muted-foreground" />
                  )}
                  <span className={tsk.status === "done" ? "line-through text-muted-foreground" : ""}>
                    {tsk.title}
                  </span>
                </button>
              ))}
          </div>

          <div ref={dayScrollRef} className="max-h-[calc(100dvh-20rem)] overflow-y-auto">
            <div
              className="relative grid"
              style={{ gridTemplateColumns: "3rem minmax(0, 1fr)", height: TOTAL_GRID_HEIGHT }}
            >
              <div>
                {Array.from({ length: TOTAL_HOURS }, (_, idx) => (
                  <div
                    key={idx}
                    className="relative text-right text-2xs text-muted-foreground/60 tabular-nums select-none"
                    style={{ height: HOUR_HEIGHT }}
                  >
                    <span className="absolute -top-2 right-2">
                      {idx === 0 ? "" : `${String(HOUR_START + idx).padStart(2, "0")}h`}
                    </span>
                  </div>
                ))}
              </div>

              <div className="relative border-l border-border">
                {Array.from({ length: TOTAL_HOURS }, (_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => openCreateModalForSlot(selectedDate, HOUR_START + idx)}
                    className="block w-full border-b border-border/50 hover:bg-foreground/[0.04] cursor-pointer"
                    style={{ height: HOUR_HEIGHT }}
                    aria-label={`Add event at ${HOUR_START + idx}:00`}
                  />
                ))}

                {selectedDayItems.events
                  .filter((e) => !e.all_day && e.start_at)
                  .map((ev) => {
                    const startDate = new Date(ev.start_at!);
                    const endDate = ev.end_at
                      ? new Date(ev.end_at)
                      : new Date(startDate.getTime() + 3600000);
                    const top = Math.max(
                      0,
                      (startDate.getHours() - HOUR_START + startDate.getMinutes() / 60) * HOUR_HEIGHT
                    );
                    const durationHours = Math.max(
                      0.5,
                      (endDate.getTime() - startDate.getTime()) / 3600000
                    );
                    const height = Math.max(28, durationHours * HOUR_HEIGHT - 2);
                    const toneCfg = getToneConfig(ev.tone);

                    return (
                      <button
                        key={ev.id}
                        type="button"
                        onClick={() => {
                          setEditingEvent(ev);
                          setIsModalOpen(true);
                        }}
                        className={`absolute inset-x-2 rounded-lg border px-3 py-1.5 text-left text-xs z-[2] cursor-pointer ${toneCfg.bg} ${toneCfg.text} ${toneCfg.border}`}
                        style={{ top, height }}
                      >
                        <div className="font-semibold truncate">{ev.title}</div>
                      </button>
                    );
                  })}

                {isSameDay(selectedDate, now) &&
                  currentMinutesY > 0 &&
                  currentMinutesY < TOTAL_GRID_HEIGHT && (
                    <div
                      className="pointer-events-none absolute inset-x-0 z-10 flex items-center"
                      style={{ top: currentMinutesY }}
                    >
                      <span className="-ml-1 size-2 rounded-full bg-red-500" />
                      <span className="h-px flex-1 bg-red-500" />
                    </div>
                  )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 4. SCHEDULE / AGENDA VIEW */}
      {viewMode === "schedule" && (
        <div className="space-y-3">
          {scheduleDays.length === 0 ? (
            <div className="py-16 text-center text-xs text-muted-foreground liquid-lens rounded-2xl">
              {t.calendar.noUpcoming}
            </div>
          ) : (
            scheduleDays.map((day) => (
              <div key={day.iso} className="liquid-lens rounded-2xl p-4 space-y-2.5">
                <div className="flex items-center justify-between border-b border-border pb-2">
                  <span className="text-xs font-semibold text-foreground capitalize">
                    {day.date.toLocaleDateString(locale, {
                      weekday: "short",
                      month: "short",
                      day: "numeric",
                    })}
                  </span>
                  <button
                    type="button"
                    onClick={() => openCreateModalForSlot(day.date)}
                    className="text-2xs text-primary hover:text-primary-hover flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="size-3" />
                    <span>{t.calendar.addEvent}</span>
                  </button>
                </div>

                <div className="space-y-2">
                  {day.events.map((ev) => {
                    const toneCfg = getToneConfig(ev.tone);
                    return (
                      <button
                        key={ev.id}
                        type="button"
                        onClick={() => {
                          setEditingEvent(ev);
                          setIsModalOpen(true);
                        }}
                        className={`w-full text-left p-2.5 rounded-xl border flex items-center justify-between gap-2 cursor-pointer ${toneCfg.bg} ${toneCfg.border}`}
                      >
                        <span className={`text-xs font-medium ${toneCfg.text}`}>{ev.title}</span>
                        <span className="text-[10px] font-mono text-muted-foreground">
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
                    );
                  })}

                  {day.tasks.map((tsk) => (
                    <button
                      key={tsk.id}
                      type="button"
                      onClick={() => handleToggleTaskStatus(tsk)}
                      className="w-full text-left p-2.5 rounded-xl bg-surface border border-border flex items-center gap-2.5 cursor-pointer"
                    >
                      {tsk.status === "done" ? (
                        <CheckSquare className="size-4 text-emerald-400 shrink-0" />
                      ) : (
                        <Square className="size-4 text-muted-foreground shrink-0" />
                      )}
                      <span
                        className={`text-xs truncate ${
                          tsk.status === "done"
                            ? "line-through text-muted-foreground"
                            : "text-foreground"
                        }`}
                      >
                        {tsk.title}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      <EventModal
        isOpen={isModalOpen}
        event={editingEvent}
        defaultDate={defaultModalDate}
        defaultStartTime={defaultModalStartTime}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveEvent}
        onDelete={async (id) => {
          await deleteEvent.mutateAsync(id);
        }}
      />
    </div>
  );
};
