import React from "react";
import { Check, Calendar, Trash2, ExternalLink } from "lucide-react";
import type { Task, Priority } from "../../types/database";
import { detectFirstUrl } from "../../lib/utils";
import { useTranslation } from "../../i18n/LanguageContext";

interface TaskRowProps {
  task: Task;
  subtaskCount?: { done: number; total: number };
  onToggleStatus: (task: Task) => void;
  onOpen: (task: Task) => void;
  onDelete: (task: Task) => void;
}

export const TaskRow: React.FC<TaskRowProps> = ({
  task,
  subtaskCount,
  onToggleStatus,
  onOpen,
  onDelete,
}) => {
  const { t } = useTranslation();
  const isDone = task.status === "done";
  const detectedUrl = detectFirstUrl(task.description);

  const getPriorityDashColor = (p: Priority) => {
    switch (p) {
      case "urgent":
        return "bg-rose-500";
      case "high":
        return "bg-orange-400";
      case "medium":
        return "bg-amber-400";
      case "low":
        return "bg-slate-400";
      default:
        return "bg-border-strong";
    }
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onOpen(task)}
      onKeyDown={(e) => {
        if (e.key === "Enter" && e.target === e.currentTarget) {
          onOpen(task);
        }
      }}
      className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-xl px-3 py-2 transition-all ${
        isDone ? "hover:bg-surface-raised/40 opacity-70" : "hover:bg-surface-raised/70"
      }`}
    >
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onToggleStatus(task);
        }}
        className={`size-5 sm:size-4 shrink-0 rounded-full border transition-all flex items-center justify-center cursor-pointer ${
          isDone
            ? "bg-emerald-500 border-emerald-500 text-background"
            : "border-muted-foreground/50 hover:border-foreground bg-transparent"
        }`}
        aria-label={isDone ? "Mark incomplete" : "Mark complete"}
      >
        {isDone && <Check className="size-3 stroke-[3]" />}
      </button>

      <div
        className={`w-3.5 h-[2px] rounded-full shrink-0 ${getPriorityDashColor(task.priority)}`}
        title={task.priority}
      />

      <div className="flex min-w-0 flex-1 flex-col gap-0.5 sm:flex-row sm:items-center sm:gap-3">
        <div className="min-w-0 flex-1">
          <p
            className={`text-sm tracking-tight truncate leading-snug ${
              isDone
                ? "text-muted-foreground line-through decoration-muted-foreground/60"
                : "text-foreground font-normal"
            }`}
          >
            {task.title}
          </p>
          {task.description && (
            <p className="text-xs text-muted-foreground/70 truncate font-mono">
              {task.description.split("\n")[0]}
            </p>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {subtaskCount && subtaskCount.total > 0 && (
            <span className="rounded px-1.5 py-0.5 text-[10px] font-mono text-muted-foreground bg-surface border border-border">
              {subtaskCount.done}/{subtaskCount.total}
            </span>
          )}

          {task.tags && task.tags.length > 0 && (
            <div className="hidden sm:flex items-center gap-1">
              {task.tags.slice(0, 2).map((tag) => (
                <span
                  key={tag}
                  className="rounded px-1.5 py-0.5 text-[10px] font-mono text-muted-foreground bg-surface border border-border"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}

          {task.due_date && (
            <span className="inline-flex items-center gap-1 text-[11px] font-mono text-muted-foreground">
              <Calendar className="size-3 text-muted-foreground/60" />
              {task.due_date}
            </span>
          )}

          {detectedUrl && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                window.open(detectedUrl, "_blank", "noopener,noreferrer");
              }}
              className="p-1.5 rounded-lg text-muted-foreground hover:text-primary hover:bg-surface transition-colors shrink-0 cursor-pointer"
              title={t.tasks.sheet.openLink}
              aria-label={t.tasks.sheet.openLink}
            >
              <ExternalLink className="size-3.5" />
            </button>
          )}

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDelete(task);
            }}
            className="p-1.5 rounded-lg text-muted-foreground/70 hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
            title={t.common.delete}
            aria-label={t.common.delete}
          >
            <Trash2 className="size-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
