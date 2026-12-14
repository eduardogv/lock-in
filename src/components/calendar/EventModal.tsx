import React, { useState, useEffect, useRef } from "react";
import { X, Calendar as CalendarIcon, Clock, MapPin, AlignLeft, Trash2 } from "lucide-react";
import type { CalendarEvent, EventTone } from "../../types/database";
import { toLocalDateIso } from "../../lib/utils";
import { useTranslation } from "../../i18n/LanguageContext";
import { useConfirm } from "../../context/ConfirmContext";

export const EVENT_TONES: {
  id: EventTone;
  label: string;
  bg: string;
  text: string;
  border: string;
  dot: string;
}[] = [
  {
    id: "violet",
    label: "Violet",
    bg: "bg-violet-500/15",
    text: "text-violet-700 dark:text-violet-300",
    border: "border-violet-500/30",
    dot: "bg-violet-400",
  },
  {
    id: "blue",
    label: "Blue",
    bg: "bg-blue-500/15",
    text: "text-blue-700 dark:text-blue-300",
    border: "border-blue-500/30",
    dot: "bg-blue-400",
  },
  {
    id: "green",
    label: "Emerald",
    bg: "bg-emerald-500/15",
    text: "text-emerald-700 dark:text-emerald-300",
    border: "border-emerald-500/30",
    dot: "bg-emerald-400",
  },
  {
    id: "amber",
    label: "Amber",
    bg: "bg-amber-500/15",
    text: "text-amber-700 dark:text-amber-300",
    border: "border-amber-500/30",
    dot: "bg-amber-400",
  },
  {
    id: "rose",
    label: "Rose",
    bg: "bg-rose-500/15",
    text: "text-rose-700 dark:text-rose-300",
    border: "border-rose-500/30",
    dot: "bg-rose-400",
  },
  {
    id: "cyan",
    label: "Cyan",
    bg: "bg-cyan-500/15",
    text: "text-cyan-700 dark:text-cyan-300",
    border: "border-cyan-500/30",
    dot: "bg-cyan-400",
  },
];

interface EventModalProps {
  isOpen: boolean;
  event: CalendarEvent | null;
  defaultDate?: string;
  defaultStartTime?: string;
  onClose: () => void;
  onSave: (data: {
    id?: string;
    title: string;
    event_date: string;
    all_day: boolean;
    start_at: string | null;
    end_at: string | null;
    tone: EventTone;
    location: string | null;
    notes: string | null;
  }) => Promise<void>;
  onDelete?: (id: string) => Promise<void>;
}

function toTimeInput(isoStr: string | null | undefined, fallback: string): string {
  if (!isoStr) return fallback;
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return fallback;
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

export const EventModal: React.FC<EventModalProps> = ({
  isOpen,
  event,
  defaultDate,
  defaultStartTime,
  onClose,
  onSave,
  onDelete,
}) => {
  const { t } = useTranslation();
  const confirm = useConfirm();

  const [title, setTitle] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [allDay, setAllDay] = useState(true);
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("10:00");
  const [tone, setTone] = useState<EventTone>("violet");
  const [location, setLocation] = useState("");
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const titleInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    if (event) {
      setTitle(event.title || "");
      setEventDate(event.event_date || defaultDate || toLocalDateIso(new Date()));
      setAllDay(event.all_day);
      setStartTime(toTimeInput(event.start_at, "09:00"));
      setEndTime(toTimeInput(event.end_at, "10:00"));
      setTone(event.tone || "violet");
      setLocation(event.location || "");
      setNotes(event.notes || "");
    } else {
      setTitle("");
      setEventDate(defaultDate || toLocalDateIso(new Date()));
      if (defaultStartTime) {
        setAllDay(false);
        setStartTime(defaultStartTime);
        const [h, m] = defaultStartTime.split(":").map(Number);
        const nextH = Math.min(23, (h || 0) + 1);
        setEndTime(`${String(nextH).padStart(2, "0")}:${String(m || 0).padStart(2, "0")}`);
      } else {
        setAllDay(true);
        setStartTime("09:00");
        setEndTime("10:00");
      }
      setTone("violet");
      setLocation("");
      setNotes("");
    }
    setTimeout(() => titleInputRef.current?.focus(), 40);
  }, [isOpen, event, defaultDate, defaultStartTime]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !eventDate) return;

    setIsSubmitting(true);
    try {
      const startAt = allDay
        ? null
        : new Date(`${eventDate}T${startTime}:00`).toISOString();
      const endAt = allDay
        ? null
        : new Date(`${eventDate}T${endTime}:00`).toISOString();

      await onSave({
        ...(event?.id ? { id: event.id } : {}),
        title: title.trim(),
        event_date: eventDate,
        all_day: allDay,
        start_at: startAt,
        end_at: endAt,
        tone,
        location: location.trim() || null,
        notes: notes.trim() || null,
      });
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!event?.id || !onDelete) return;
    const ok = await confirm({
      title: t.calendar.modal.deleteEvent,
      description: event.title,
      confirmLabel: t.common.delete,
      variant: "danger",
    });
    if (!ok) return;
    setIsSubmitting(true);
    try {
      await onDelete(event.id);
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md liquid-lens-raised rounded-2xl shadow-2xl border border-border-strong overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <div className="flex items-center gap-2">
            <div className="size-8 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
              <CalendarIcon className="size-4" />
            </div>
            <h3 className="text-sm font-semibold text-foreground">
              {event ? t.calendar.modal.editTitle : t.calendar.modal.createTitle}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground p-1 cursor-pointer"
            aria-label={t.common.close}
          >
            <X className="size-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs">
          <input
            ref={titleInputRef}
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={t.calendar.modal.titlePlaceholder}
            className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-surface text-sm text-foreground placeholder:text-subtle-foreground outline-none focus:border-primary/60"
          />

          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex-1 space-y-1">
                <label className="text-2xs font-mono uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                  <CalendarIcon className="size-3" />
                  <span>{t.calendar.modal.dateLabel}</span>
                </label>
                <input
                  type="date"
                  required
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-xl border border-border bg-surface text-xs text-foreground outline-none focus:border-primary/60 font-mono"
                />
              </div>

              <label className="flex items-center gap-2 pt-4 text-xs text-muted-foreground cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={allDay}
                  onChange={(e) => setAllDay(e.target.checked)}
                  className="size-4 rounded border-border bg-surface accent-primary cursor-pointer"
                />
                <span>{t.calendar.allDay}</span>
              </label>
            </div>

            {!allDay && (
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-2xs font-mono uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                    <Clock className="size-3" />
                    <span>{t.calendar.modal.startTime}</span>
                  </label>
                  <input
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full px-3 py-1.5 rounded-xl border border-border bg-surface text-xs text-foreground outline-none focus:border-primary/60 font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-2xs font-mono uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                    <Clock className="size-3" />
                    <span>{t.calendar.modal.endTime}</span>
                  </label>
                  <input
                    type="time"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full px-3 py-1.5 rounded-xl border border-border bg-surface text-xs text-foreground outline-none focus:border-primary/60 font-mono"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <label className="text-2xs font-mono uppercase tracking-wider text-muted-foreground">
              {t.calendar.modal.toneLabel}
            </label>
            <div className="flex items-center gap-2">
              {EVENT_TONES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTone(item.id)}
                  className={`size-6 rounded-full ${item.dot} transition-transform cursor-pointer ${
                    tone === item.id
                      ? "ring-2 ring-primary ring-offset-2 ring-offset-surface-raised scale-110"
                      : "opacity-70 hover:opacity-100"
                  }`}
                  title={item.label}
                />
              ))}
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-2xs font-mono uppercase tracking-wider text-muted-foreground flex items-center gap-1">
              <MapPin className="size-3" />
              <span>{t.calendar.modal.locationLabel}</span>
            </label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder={t.calendar.modal.locationPlaceholder}
              className="w-full px-3 py-1.5 rounded-xl border border-border bg-surface text-xs text-foreground placeholder:text-subtle-foreground outline-none focus:border-primary/60"
            />
          </div>

          <div className="space-y-1">
            <label className="text-2xs font-mono uppercase tracking-wider text-muted-foreground flex items-center gap-1">
              <AlignLeft className="size-3" />
              <span>{t.calendar.modal.notesLabel}</span>
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t.calendar.modal.notesPlaceholder}
              className="w-full px-3 py-1.5 rounded-xl border border-border bg-surface text-xs text-foreground placeholder:text-subtle-foreground outline-none focus:border-primary/60 resize-none"
            />
          </div>

          <div className="pt-3 flex items-center justify-between border-t border-border">
            {event?.id && onDelete ? (
              <button
                type="button"
                onClick={handleDelete}
                disabled={isSubmitting}
                className="text-xs text-rose-600 dark:text-rose-400 hover:text-rose-500 dark:hover:text-rose-300 flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="size-3.5" />
                <span>{t.calendar.modal.deleteEvent}</span>
              </button>
            ) : (
              <div />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                disabled={isSubmitting}
                className="px-3 py-1.5 rounded-xl border border-border text-xs text-muted-foreground hover:text-foreground cursor-pointer"
              >
                {t.common.cancel}
              </button>
              <button
                type="submit"
                disabled={isSubmitting || !title.trim()}
                className="px-4 py-1.5 rounded-xl bg-primary hover:bg-primary-hover text-primary-foreground text-xs font-semibold disabled:opacity-50 cursor-pointer"
              >
                {t.calendar.modal.saveEvent}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
