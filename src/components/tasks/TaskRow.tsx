import React from "react";
import { Check, Calendar, Trash2, ExternalLink, Folder as FolderIcon } from "lucide-react";
import type { Task, Priority, Folder } from "../../types/database";
import { detectFirstUrl, extractHost, sanitizeExternalUrl } from "../../lib/utils";
import { useTranslation } from "../../i18n/LanguageContext";

interface TaskRowProps {
  task: Task;
  isSelected?: boolean;
  folder?: Folder;
  subtaskCount?: { done: number; total: number };
  onToggleStatus: (task: Task) => void;
  onOpen: (task: Task) => void;
  onDelete: (task: Task) => void;
}

export const TaskRow: React.FC<TaskRowProps> = ({
  task,
  isSelected = false,
  folder,
  subtaskCount,
  onToggleStatus,
  onOpen,
  onDelete,
}) => {
  const { t } = useTranslation();
  const isDone = task.status === "done";
  const detectedUrl = detectFirstUrl(task.description);
  const safeUrl = sanitizeExternalUrl(detectedUrl);
  const urlHost = extractHost(safeUrl);

  // Show a text snippet only if description has meaningful non-URL text
  const nonUrlSnippet = (() => {
    if (!task.description) return "";
    const cleaned = task.description
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => line && !/^https?:\/\/\S+$/.test(line))[0];
    return cleaned || "";
  })();

  const getPriorityDotColor = (p: Priority) => {
    switch (p) {
      case "urgent":
        return "bg-rose-500";
      case "high":
        return "bg-orange-400";
      case "medium":
        return "bg-blue-400";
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
      className={`flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 transition-all ${
        isSelected
          ? "bg-primary/15 ring-1 ring-inset ring-primary/35"
          : isDone
          ? "hover:bg-surface-raised/40 opacity-70"
          : "hover:bg-surface-raised/70"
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

      <span
        className={`size-2 rounded-full shrink-0 ${getPriorityDotColor(task.priority)}`}
        title={task.priority}
      />

      <div className="flex min-w-0 flex-1 flex-col gap-0.5 sm:flex-row sm:items-center sm:gap-2.5">
        <div className="min-w-0 flex-1">
          <p
            className={`text-sm tracking-tight truncate leading-snug ${
              isDone
                ? "text-muted-foreground line-through decoration-muted-foreground/60"
                : "text-foreground font-medium"
            }`}
          >
            {task.title}
          </p>
          {nonUrlSnippet && (
            <p className="text-xs text-muted-foreground/75 truncate">{nonUrlSnippet}</p>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1.5 flex-wrap sm:flex-nowrap">
          {folder && (
            <span
              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium max-w-[96px]"
              style={{
                backgroundColor: `${folder.color}20`,
                color: folder.color,
                border: `1px solid ${folder.color}40`,
              }}
            >
              <FolderIcon className="size-2.5 shrink-0" />
              <span className="truncate">{folder.name}</span>
            </span>
          )}

          {subtaskCount && subtaskCount.total > 0 && (
            <span className="rounded px-1.5 py-0.5 text-[10px] font-mono text-muted-foreground bg-surface border border-border">
              {subtaskCount.done}/{subtaskCount.total}
            </span>
          )}

          {safeUrl && (
            <a
              href={safeUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-surface-sunken border border-border text-[10px] font-mono text-primary hover:border-primary/50 transition-colors shrink-0 max-w-[110px]"
              title={t.tasks.sheet.openLink}
              aria-label={t.tasks.sheet.openLink}
            >
              <ExternalLink className="size-2.5 shrink-0" />
              <span className="truncate">{urlHost || "link"}</span>
            </a>
          )}

          {task.due_date && (
            <span className="inline-flex items-center gap-1 text-[11px] font-mono text-muted-foreground shrink-0">
              <Calendar className="size-3 text-muted-foreground/60" />
              {task.due_date}
            </span>
          )}

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDelete(task);
            }}
            className="p-1.5 rounded-lg text-muted-foreground/70 hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer shrink-0"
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
