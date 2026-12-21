import React from "react";
import { Check, Bookmark } from "lucide-react";
import type { Task, Priority } from "../../types/database";
import { detectFirstUrl, extractHost, sanitizeExternalUrl } from "../../lib/utils";

interface TaskRowProps {
  task: Task;
  isSelected?: boolean;
  onToggleStatus: (task: Task) => void;
  onOpen: (task: Task) => void;
}

function getPriorityColor(priority: Priority): string {
  switch (priority) {
    case "urgent":
      return "bg-rose-500";
    case "high":
      return "bg-orange-400";
    case "medium":
      return "bg-blue-400";
    case "low":
      return "bg-slate-400";
    default:
      return "bg-zinc-600/70";
  }
}

export const TaskRow: React.FC<TaskRowProps> = ({
  task,
  isSelected = false,
  onToggleStatus,
  onOpen,
}) => {
  const isDone = task.status === "done";
  const safeUrl = sanitizeExternalUrl(detectFirstUrl(task.description));
  const urlHost = extractHost(safeUrl);
  const priorityColor = getPriorityColor(task.priority);

  return (
    <div
      role="button"
      tabIndex={0}
      data-task-row-id={task.id}
      onClick={() => onOpen(task)}
      onKeyDown={(e) => {
        if (e.key === "Enter" && e.target === e.currentTarget) {
          onOpen(task);
        }
      }}
      className={`flex items-center gap-2.5 px-2.5 lg:px-3 py-2.5 lg:py-2 rounded-lg cursor-pointer transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-primary/50 ${
        isSelected
          ? "lg:bg-primary/[0.14] dark:lg:bg-primary/[0.18] lg:shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] active:bg-primary/15"
          : "hover:bg-surface-raised/60 active:bg-primary/15"
      } ${isDone ? "opacity-75" : ""}`}
    >
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onToggleStatus(task);
        }}
        className={`size-[18px] lg:size-4 shrink-0 rounded-full border flex items-center justify-center cursor-pointer transition-colors ${
          isDone
            ? "bg-emerald-500 border-emerald-500 text-white"
            : "border-muted-foreground/45 hover:border-foreground bg-transparent"
        }`}
        aria-label={isDone ? "Mark incomplete" : "Mark complete"}
      >
        {isDone && <Check className="size-2.5 stroke-[3]" />}
      </button>

      {/* Mobile: vertical priority bar; Desktop: priority dot */}
      <span
        className={`w-1 h-4 rounded-full shrink-0 lg:hidden ${priorityColor}`}
        title={task.priority}
      />
      <span
        className={`hidden lg:inline-block size-2 rounded-full shrink-0 ${priorityColor}`}
        title={task.priority}
      />

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5 min-w-0">
          <p
            className={`text-[13px] lg:text-xs font-medium truncate leading-snug ${
              isDone
                ? "line-through text-muted-foreground"
                : "text-foreground"
            }`}
          >
            {task.title}
          </p>
          {task.source_clip_id && (
            <Bookmark
              className="size-3 text-primary/70 shrink-0"
              aria-hidden="true"
            />
          )}
        </div>

        {(urlHost || task.due_date) && (
          <div className="flex lg:hidden items-center gap-2 mt-0.5 text-[11px] font-mono text-muted-foreground">
            {urlHost && <span className="text-primary truncate">{urlHost}</span>}
            {task.due_date && <span className="shrink-0">{task.due_date}</span>}
          </div>
        )}
      </div>

      {/* Desktop right metadata */}
      {(safeUrl || task.due_date) && (
        <div className="hidden lg:flex items-center gap-2 shrink-0">
          {safeUrl && urlHost && (
            <a
              href={safeUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-surface-sunken border border-border text-primary hover:border-primary/50 transition-colors shrink-0 max-w-[130px] truncate"
            >
              {urlHost}
            </a>
          )}
          {task.due_date && (
            <span className="text-[11px] font-mono text-muted-foreground shrink-0">
              {task.due_date}
            </span>
          )}
        </div>
      )}
    </div>
  );
};
