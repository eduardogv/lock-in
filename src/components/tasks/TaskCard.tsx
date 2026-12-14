import React, { useState, useRef, useEffect } from "react";
import {
  CheckCircle2,
  Circle,
  Clock,
  Calendar,
  Trash2,
  Tag,
  ExternalLink,
  MoreHorizontal,
  ArrowRight,
} from "lucide-react";
import type { Task, Priority, TaskStatus } from "../../types/database";
import { detectFirstUrl, extractHost, sanitizeExternalUrl } from "../../lib/utils";
import { StorageImage } from "../common/StorageImage";
import { useTranslation } from "../../i18n/LanguageContext";

interface TaskCardProps {
  task: Task;
  subtaskCount?: { done: number; total: number };
  onToggleStatus: (task: Task) => void;
  onMoveStatus: (task: Task, nextStatus: TaskStatus) => void;
  onDelete: (task: Task) => void;
  onOpen: (task: Task) => void;
  onOpenImage: (src: string) => void;
  onDragStart?: (e: React.DragEvent, id: string) => void;
}

const ALL_STATUSES: TaskStatus[] = ["todo", "in_progress", "review", "done"];

export const TaskCard: React.FC<TaskCardProps> = ({
  task,
  subtaskCount,
  onToggleStatus,
  onMoveStatus,
  onDelete,
  onOpen,
  onOpenImage,
  onDragStart,
}) => {
  const { t } = useTranslation();
  const isDone = task.status === "done";
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, [menuOpen]);

  const detectedUrl = detectFirstUrl(task.description);
  const safeUrl = sanitizeExternalUrl(detectedUrl);
  const urlHostname = extractHost(safeUrl);

  const getPriorityBadge = (priority: Priority) => {
    switch (priority) {
      case "urgent":
        return "bg-rose-500/10 text-rose-400 border-rose-500/30";
      case "high":
        return "bg-amber-500/10 text-amber-400 border-amber-500/30";
      case "medium":
        return "bg-blue-500/10 text-blue-400 border-blue-500/30";
      case "low":
        return "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/30";
      default:
        return null;
    }
  };

  const priorityStyle = getPriorityBadge(task.priority);
  const hasImage = Boolean(task.image_storage_path || task.image_url);

  return (
    <div
      draggable
      onDragStart={(e) => onDragStart?.(e, task.id)}
      onClick={() => onOpen(task)}
      className={`relative p-3.5 rounded-xl liquid-lens border transition-all duration-150 cursor-pointer ${
        menuOpen ? "z-30" : ""
      } ${
        isDone
          ? "bg-surface/40 border-border opacity-75"
          : "border-border hover:border-border-strong hover:bg-surface-raised/60"
      }`}
    >
      <div className="flex items-start gap-2.5">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleStatus(task);
          }}
          className="mt-0.5 text-muted-foreground hover:text-primary transition-colors shrink-0 cursor-pointer"
          aria-label={isDone ? "Mark pending" : "Mark completed"}
        >
          {isDone ? (
            <CheckCircle2 className="size-4 text-emerald-600 dark:text-emerald-400" />
          ) : task.status === "in_progress" ? (
            <Clock className="size-4 text-blue-400" />
          ) : (
            <Circle className="size-4 text-muted-foreground" />
          )}
        </button>

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <p
              className={`text-xs leading-relaxed font-medium break-words ${
                isDone ? "line-through text-muted-foreground" : "text-foreground"
              }`}
            >
              {task.title}
            </p>

            {/* Always-visible touch-friendly actions menu */}
            <div className="relative shrink-0" ref={menuRef}>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setMenuOpen((prev) => !prev);
                }}
                className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-foreground/[0.06] cursor-pointer"
                aria-label={t.common.moreActions}
              >
                <MoreHorizontal className="size-4" />
              </button>

              {menuOpen && (
                <div
                  className="absolute right-0 top-full mt-1 w-44 rounded-xl border border-border-strong bg-surface-raised shadow-2xl p-1.5 z-30 space-y-0.5"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="px-2 py-1 text-[10px] font-mono uppercase text-muted-foreground">
                    {t.tasks.sheet.moveColumn}
                  </div>
                  {ALL_STATUSES.filter((s) => s !== task.status).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onMoveStatus(task, s);
                      }}
                      className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs text-foreground hover:bg-foreground/[0.06] text-left cursor-pointer"
                    >
                      <ArrowRight className="size-3 text-primary" />
                      <span>{t.tasks.statuses[s]}</span>
                    </button>
                  ))}
                  <div className="h-px bg-border my-1" />
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onDelete(task);
                    }}
                    className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs text-rose-400 hover:bg-rose-500/10 text-left cursor-pointer"
                  >
                    <Trash2 className="size-3.5" />
                    <span>{t.common.delete}</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {task.description && (
            <p className="mt-1 text-2xs text-muted-foreground line-clamp-2 leading-normal">
              {task.description}
            </p>
          )}

          {safeUrl && (
            <div className="mt-1.5">
              <a
                href={safeUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-surface/80 hover:bg-surface-raised border border-border text-[11px] font-mono text-primary hover:underline max-w-full cursor-pointer"
              >
                <ExternalLink className="size-3 shrink-0" />
                <span className="truncate">{urlHostname || safeUrl}</span>
              </a>
            </div>
          )}

          {hasImage && (
            <div className="mt-2.5 rounded-lg overflow-hidden border border-border">
              <StorageImage
                storagePath={task.image_storage_path}
                fallbackUrl={task.image_url}
                alt={task.title}
                className="w-full h-28 object-cover"
                onClick={(src) => onOpenImage(src)}
              />
            </div>
          )}

          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
            {priorityStyle && (
              <span
                className={`px-1.5 py-0.5 rounded text-[10px] font-mono uppercase font-semibold border ${priorityStyle}`}
              >
                {t.tasks.priorities[task.priority]}
              </span>
            )}

            {subtaskCount && subtaskCount.total > 0 && (
              <span className="px-1.5 py-0.5 rounded bg-surface border border-border text-[10px] font-mono text-muted-foreground">
                {subtaskCount.done}/{subtaskCount.total}
              </span>
            )}

            {task.tags &&
              task.tags.map((tag) => (
                <span
                  key={tag}
                  className="px-1.5 py-0.5 rounded bg-surface border border-border text-[10px] font-mono text-muted-foreground flex items-center gap-1"
                >
                  <Tag className="size-2.5 text-primary" />
                  <span>{tag}</span>
                </span>
              ))}

            {task.due_date && (
              <span className="px-1.5 py-0.5 rounded bg-surface border border-border text-[10px] font-mono text-muted-foreground flex items-center gap-1">
                <Calendar className="size-2.5" />
                <span>{task.due_date}</span>
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
