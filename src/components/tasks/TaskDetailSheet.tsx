import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  X,
  Trash2,
  Image as ImageIcon,
  Plus,
  Check,
  ArrowUpLeft,
  ArrowUpRight,
  Bookmark,
  ExternalLink,
} from "lucide-react";
import type { Clip, Folder, Task, Priority, TaskStatus } from "../../types/database";
import { uploadMediaFile, removeMediaFile } from "../../lib/storage";
import {
  detectFirstUrl,
  sanitizeExternalUrl,
  toLocalDateIso,
  addDaysLocalIso,
} from "../../lib/utils";
import { useAuth } from "../../context/AuthContext";
import { useTranslation } from "../../i18n/LanguageContext";
import { useConfirm } from "../../context/ConfirmContext";
import { TagCombobox } from "./TagCombobox";
import { StorageImage } from "../common/StorageImage";

interface TaskDetailSheetProps {
  task: Task | null;
  allTasks: Task[];
  availableTags: string[];
  isOpen: boolean;
  variant?: "drawer" | "inline";
  folderName?: string | null;
  folderColor?: string | null;
  sourceClip?: Clip | null;
  folders?: Folder[];
  onOpenClip?: (clip: Clip) => void;
  onUpdateClipFolder?: (clipId: string, folderId: string | null) => void;
  onClose: () => void;
  onUpdateTask: (id: string, updates: Partial<Task>) => Promise<void>;
  onDeleteTask: (task: Task) => Promise<void>;
  onOpenTask: (task: Task) => void;
  onCreateSubtask: (parentId: string, title: string) => Promise<void>;
  onToggleSubtask: (subtask: Task) => Promise<void>;
  onOpenImage: (src: string) => void;
}

function getPriorityPillClass(priority: Priority): string {
  switch (priority) {
    case "urgent":
      return "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/35";
    case "high":
      return "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/35";
    case "medium":
      return "bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/35";
    case "low":
      return "bg-zinc-500/15 text-zinc-700 dark:text-zinc-300 border-zinc-500/35";
    default:
      return "bg-surface-sunken text-muted-foreground border-border";
  }
}

function getStatusDotClass(status: TaskStatus): string {
  switch (status) {
    case "in_progress":
      return "bg-blue-400";
    case "review":
      return "bg-amber-400";
    case "done":
      return "bg-emerald-400";
    default:
      return "bg-zinc-400";
  }
}

export const TaskDetailSheet: React.FC<TaskDetailSheetProps> = ({
  task,
  allTasks,
  availableTags,
  isOpen,
  variant = "drawer",
  folderName,
  folderColor,
  sourceClip,
  folders,
  onOpenClip,
  onUpdateClipFolder,
  onClose,
  onUpdateTask,
  onDeleteTask,
  onOpenTask,
  onCreateSubtask,
  onToggleSubtask,
  onOpenImage,
}) => {
  const { t } = useTranslation();
  const confirm = useConfirm();
  const { user } = useAuth();
  const titleRef = useRef<HTMLTextAreaElement>(null);
  const dragZoneRef = useRef<HTMLDivElement>(null);
  const dragStartYRef = useRef(0);
  const dragStartTimeRef = useRef(0);
  const isDraggingRef = useRef(false);
  const dragOffsetRef = useRef(0);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<TaskStatus>("todo");
  const [priority, setPriority] = useState<Priority>("none");
  const [dueDate, setDueDate] = useState("");
  const [dueTime, setDueTime] = useState("");
  const [showTimeInput, setShowTimeInput] = useState(false);
  const [newSubtaskTitle, setNewSubtaskTitle] = useState("");
  const [isAddingTag, setIsAddingTag] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [dragOffset, setDragOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    if (task) {
      setTitle(task.title || "");
      setDescription(task.description || "");
      setStatus(task.status || "todo");
      setPriority(task.priority || "none");
      setDueDate(task.due_date || "");
      const formattedTime = task.due_time ? task.due_time.slice(0, 5) : "";
      setDueTime(formattedTime);
      setShowTimeInput(Boolean(formattedTime));
      setIsAddingTag(false);
    }
  }, [task]);

  useEffect(() => {
    dragOffsetRef.current = 0;
    isDraggingRef.current = false;
    setDragOffset(0);
    setIsDragging(false);
  }, [isOpen, task?.id]);

  useEffect(() => {
    const el = titleRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [title, isOpen, task?.id]);

  const handleRequestClose = useCallback(() => {
    if (task) {
      const trimmedTitle = title.trim();
      if (trimmedTitle && trimmedTitle !== task.title) {
        onUpdateTask(task.id, { title: trimmedTitle });
      }
      if (description !== (task.description || "")) {
        onUpdateTask(task.id, { description: description || null });
      }
    }
    dragOffsetRef.current = 0;
    isDraggingRef.current = false;
    setDragOffset(0);
    setIsDragging(false);
    onClose();
  }, [task, title, description, onUpdateTask, onClose]);

  useEffect(() => {
    if (variant === "inline" || !isOpen || !task) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        handleRequestClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [variant, isOpen, task, handleRequestClose]);

  // Lock background scroll & prevent iOS Safari pull-to-refresh while drawer is open
  useEffect(() => {
    if (variant !== "drawer" || !isOpen) return;
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevOverscrollY = document.documentElement.style.overscrollBehaviorY;

    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    document.documentElement.style.overscrollBehaviorY = "none";

    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.documentElement.style.overscrollBehaviorY = prevOverscrollY;
    };
  }, [variant, isOpen]);

  // Native non-passive touch listeners for smooth swipe-down dismissal on mobile
  useEffect(() => {
    const el = dragZoneRef.current;
    if (variant !== "drawer" || !isOpen || !el) return;

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest("button, select, option, input, textarea, a")) return;
      dragStartYRef.current = e.touches[0].clientY;
      dragStartTimeRef.current = Date.now();
      isDraggingRef.current = true;
      setIsDragging(true);
    };

    const onTouchMove = (e: TouchEvent) => {
      if (!isDraggingRef.current) return;
      e.preventDefault();
      const deltaY = Math.max(0, e.touches[0].clientY - dragStartYRef.current);
      dragOffsetRef.current = deltaY;
      setDragOffset(deltaY);
    };

    const onTouchEnd = () => {
      if (!isDraggingRef.current) return;
      const elapsed = Math.max(1, Date.now() - dragStartTimeRef.current);
      const velocity = dragOffsetRef.current / elapsed;
      const shouldClose =
        dragOffsetRef.current >= 85 ||
        (dragOffsetRef.current >= 30 && velocity >= 0.45);

      isDraggingRef.current = false;
      setIsDragging(false);

      if (shouldClose) {
        dragOffsetRef.current = 0;
        setDragOffset(0);
        handleRequestClose();
      } else {
        dragOffsetRef.current = 0;
        setDragOffset(0);
      }
    };

    el.addEventListener("touchstart", onTouchStart, { passive: true });
    el.addEventListener("touchmove", onTouchMove, { passive: false });
    el.addEventListener("touchend", onTouchEnd, { passive: true });
    el.addEventListener("touchcancel", onTouchEnd, { passive: true });

    return () => {
      el.removeEventListener("touchstart", onTouchStart);
      el.removeEventListener("touchmove", onTouchMove);
      el.removeEventListener("touchend", onTouchEnd);
      el.removeEventListener("touchcancel", onTouchEnd);
    };
  }, [variant, isOpen, handleRequestClose]);

  if (!isOpen || !task) return null;

  const subtasks = allTasks.filter((item) => item.parent_id === task.id);
  const doneSubtasksCount = subtasks.filter((item) => item.status === "done").length;
  const parentTask = task.parent_id ? allTasks.find((item) => item.id === task.parent_id) : null;
  const detectedUrl = detectFirstUrl(description || task.description);
  const safeUrl = sanitizeExternalUrl(detectedUrl);
  const hasImage = Boolean(task.image_storage_path || task.image_url);
  const isDone = status === "done";
  const todayIso = toLocalDateIso(new Date());
  const tomorrowIso = addDaysLocalIso(new Date(), 1);
  const sourceClipFolderColor =
    sourceClip?.folder_id && folders
      ? folders.find((f) => f.id === sourceClip.folder_id)?.color || "#71717a"
      : folderColor || "#71717a";

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    setIsUploading(true);
    try {
      const storagePath = await uploadMediaFile(user.id, "tasks", file);
      if (task.image_storage_path && !task.source_clip_id) {
        await removeMediaFile(task.image_storage_path);
      }
      await onUpdateTask(task.id, { image_storage_path: storagePath, image_url: null });
    } catch (err) {
      console.error("Failed to upload task image:", err);
    } finally {
      setIsUploading(false);
    }
  };

  const handleRemoveImage = async () => {
    const prevPath = task.image_storage_path;
    await onUpdateTask(task.id, { image_storage_path: null, image_url: null });
    if (prevPath && !task.source_clip_id) {
      await removeMediaFile(prevPath);
    }
  };

  const handleAddSubtaskSubmit = async () => {
    const trimmed = newSubtaskTitle.trim();
    if (!trimmed) return;
    setNewSubtaskTitle("");
    await onCreateSubtask(task.id, trimmed);
  };

  const handleDelete = async () => {
    const ok = await confirm({
      title: t.common.delete,
      description: task.title,
      confirmLabel: t.common.delete,
      variant: "danger",
    });
    if (!ok) return;
    setIsDeleting(true);
    try {
      await onDeleteTask(task);
      onClose();
    } finally {
      setIsDeleting(false);
    }
  };

  const headerBar = (
    <div className="px-4 py-2.5 border-b border-border flex items-center justify-between gap-2 shrink-0">
      {parentTask ? (
        <button
          type="button"
          onClick={() => onOpenTask(parentTask)}
          className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground font-mono transition-colors cursor-pointer min-w-0"
        >
          <ArrowUpLeft className="size-3.5 shrink-0" />
          <span className="truncate max-w-[200px]">{parentTask.title}</span>
        </button>
      ) : (
        <div className="flex items-center gap-1.5 min-w-0">
          <span className={`size-2 rounded-full shrink-0 ${getStatusDotClass(status)}`} />
          <select
            value={status}
            onChange={(e) => {
              const next = e.target.value as TaskStatus;
              setStatus(next);
              onUpdateTask(task.id, { status: next });
            }}
            aria-label={t.tasks.sheet.status}
            className="text-xs font-mono text-muted-foreground hover:text-foreground bg-transparent outline-none cursor-pointer"
          >
            <option value="todo">{t.tasks.statuses.todo}</option>
            <option value="in_progress">{t.tasks.statuses.in_progress}</option>
            <option value="review">{t.tasks.statuses.review}</option>
            <option value="done">{t.tasks.statuses.done}</option>
          </select>
        </div>
      )}

      <div className="flex items-center gap-2 shrink-0">
        <select
          value={priority}
          onChange={(e) => {
            const next = e.target.value as Priority;
            setPriority(next);
            onUpdateTask(task.id, { priority: next });
          }}
          aria-label={t.tasks.sheet.priority}
          className={`px-2 py-0.5 rounded-md border text-[11px] font-medium outline-none cursor-pointer ${getPriorityPillClass(
            priority
          )}`}
        >
          <option value="none">{t.tasks.priorities.none}</option>
          <option value="low">{t.tasks.priorities.low}</option>
          <option value="medium">{t.tasks.priorities.medium}</option>
          <option value="high">{t.tasks.priorities.high}</option>
          <option value="urgent">{t.tasks.priorities.urgent}</option>
        </select>

        {variant === "drawer" && (
          <button
            type="button"
            onClick={handleRequestClose}
            className="size-9 rounded-xl bg-surface/80 border border-border flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-surface-raised transition-colors cursor-pointer shrink-0"
            aria-label={t.common.close}
          >
            <X className="size-5" />
          </button>
        )}
      </div>
    </div>
  );

  const panelContent = (
    <div
      className={
        variant === "inline"
          ? "w-full liquid-lens-raised rounded-2xl border border-border-strong shadow-xl flex flex-col overflow-hidden max-h-[calc(100dvh-8.5rem)]"
          : "w-full md:max-w-md max-h-[88dvh] md:h-full md:max-h-none rounded-t-2xl md:rounded-none bg-surface border-t md:border-t-0 md:border-l border-border-strong shadow-2xl flex flex-col overflow-hidden pb-safe"
      }
      style={
        variant === "drawer"
          ? {
              transform: `translateY(${dragOffset}px)`,
              transition: isDragging
                ? "none"
                : "transform 200ms cubic-bezier(0.22, 1, 0.36, 1)",
            }
          : undefined
      }
      onClick={(e) => e.stopPropagation()}
    >
      {/* Top Drag Handle + Header */}
      {variant === "drawer" ? (
        <div ref={dragZoneRef} className="shrink-0 touch-none select-none">
          <div className="pt-3.5 pb-2.5 flex items-center justify-center cursor-grab active:cursor-grabbing md:hidden">
            <div className="w-14 h-1.5 rounded-full bg-muted-foreground/35" />
          </div>
          {headerBar}
        </div>
      ) : (
        headerBar
      )}

      {/* Scrollable Body */}
      <div
        className={`flex-1 overflow-y-auto p-4 space-y-3.5 ${
          variant === "drawer" ? "overscroll-contain touch-pan-y" : ""
        }`}
      >
        {/* Title Row */}
        <div className="flex items-start gap-2.5">
          <button
            type="button"
            onClick={() => {
              const nextStatus: TaskStatus = isDone ? "todo" : "done";
              setStatus(nextStatus);
              onUpdateTask(task.id, { status: nextStatus });
            }}
            className={`mt-0.5 size-[18px] sm:size-4 rounded-full border transition-colors flex items-center justify-center shrink-0 cursor-pointer ${
              isDone
                ? "bg-emerald-500 border-emerald-500 text-white"
                : status === "in_progress"
                ? "border-blue-400 bg-blue-400/10"
                : "border-muted-foreground/50 hover:border-foreground"
            }`}
            aria-label="Toggle task status"
          >
            {isDone && <Check className="size-2.5 stroke-[3]" />}
          </button>

          <textarea
            ref={titleRef}
            rows={1}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onBlur={() => {
              if (title.trim() && title.trim() !== task.title) {
                onUpdateTask(task.id, { title: title.trim() });
              }
            }}
            placeholder={t.tasks.modal.titlePlaceholder}
            className={`w-full bg-transparent text-sm font-semibold text-foreground outline-none resize-none overflow-hidden leading-snug tracking-tight ${
              isDone ? "line-through text-muted-foreground decoration-muted-foreground/50" : ""
            }`}
          />
        </div>

        {/* 2-Column Sunken Meta Tiles */}
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="p-2.5 rounded-xl surface-sunken-well">
            <div className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground/75">
              {t.tasks.sheet.dueDate}
            </div>
            <div className="mt-1 flex items-center gap-1.5 flex-wrap">
              <input
                type="date"
                value={dueDate}
                onChange={(e) => {
                  const val = e.target.value;
                  setDueDate(val);
                  onUpdateTask(task.id, { due_date: val || null });
                }}
                aria-label={t.tasks.sheet.dueDate}
                className="w-full min-w-0 bg-transparent text-xs font-mono text-foreground outline-none cursor-pointer"
              />
              {showTimeInput ? (
                <div className="flex items-center gap-1 w-full">
                  <input
                    type="time"
                    value={dueTime}
                    onChange={(e) => {
                      const val = e.target.value;
                      setDueTime(val);
                      onUpdateTask(task.id, { due_time: val || null });
                    }}
                    aria-label={t.tasks.sheet.dueTime}
                    className="bg-transparent text-[11px] font-mono text-muted-foreground outline-none cursor-pointer"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setDueTime("");
                      setShowTimeInput(false);
                      onUpdateTask(task.id, { due_time: null });
                    }}
                    className="text-muted-foreground/70 hover:text-foreground cursor-pointer"
                    aria-label={t.common.close}
                  >
                    <X className="size-3" />
                  </button>
                </div>
              ) : (
                dueDate && (
                  <button
                    type="button"
                    onClick={() => setShowTimeInput(true)}
                    className="text-[10px] font-mono text-muted-foreground/70 hover:text-foreground cursor-pointer"
                  >
                    + {t.tasks.sheet.dueTime.toLowerCase()}
                  </button>
                )
              )}

              <div className="flex items-center gap-1 w-full pt-0.5">
                <button
                  type="button"
                  onClick={() => {
                    const next = dueDate === todayIso ? "" : todayIso;
                    setDueDate(next);
                    onUpdateTask(task.id, { due_date: next || null });
                  }}
                  className={`px-1.5 py-0.5 rounded-md border text-[10px] font-medium transition-colors cursor-pointer ${
                    dueDate === todayIso
                      ? "bg-primary/15 border-primary/40 text-primary"
                      : "bg-surface/70 border-border text-muted-foreground hover:text-foreground hover:border-border-strong"
                  }`}
                >
                  {t.tasks.sheet.today}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const next = dueDate === tomorrowIso ? "" : tomorrowIso;
                    setDueDate(next);
                    onUpdateTask(task.id, { due_date: next || null });
                  }}
                  className={`px-1.5 py-0.5 rounded-md border text-[10px] font-medium transition-colors cursor-pointer ${
                    dueDate === tomorrowIso
                      ? "bg-primary/15 border-primary/40 text-primary"
                      : "bg-surface/70 border-border text-muted-foreground hover:text-foreground hover:border-border-strong"
                  }`}
                >
                  {t.tasks.sheet.tomorrow}
                </button>
              </div>
            </div>
          </div>

          <div className="p-2.5 rounded-xl surface-sunken-well">
            <div className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground/75">
              {t.tasks.sheet.tags}
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-1">
              {(task.tags || []).map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-0.5 text-[11px] font-mono text-primary"
                >
                  #{tag}
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateTask(task.id, {
                        tags: (task.tags || []).filter((item) => item !== tag),
                      })
                    }
                    className="text-muted-foreground/60 hover:text-foreground cursor-pointer"
                    aria-label={`${t.common.delete} ${tag}`}
                  >
                    <X className="size-2.5" />
                  </button>
                </span>
              ))}

              {isAddingTag ? (
                <div className="w-full mt-1">
                  <TagCombobox
                    autoFocus
                    hideBadges
                    availableTags={availableTags}
                    selectedTags={task.tags || []}
                    placeholder={t.tasks.sheet.tagPlaceholder}
                    createLabel={t.tasks.sheet.createTag}
                    onAddTag={(newTag) => {
                      const nextTags = [...(task.tags || [])];
                      if (!nextTags.includes(newTag)) nextTags.push(newTag);
                      onUpdateTask(task.id, { tags: nextTags });
                      setIsAddingTag(false);
                    }}
                  />
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsAddingTag(true)}
                  className="text-[11px] font-mono text-muted-foreground/75 hover:text-foreground cursor-pointer"
                >
                  {t.tasks.sheet.addTag}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Bidirectional Link back to Source Clip */}
        {sourceClip && onOpenClip && (
          <div className="px-2.5 py-2 rounded-xl surface-sunken-well flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-1.5 min-w-0">
              <Bookmark className="size-3.5 text-primary shrink-0" />
              <span className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground shrink-0">
                {t.tasks.sheet.fromClip}:
              </span>
              <span className="text-xs text-foreground truncate">{sourceClip.title}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                if (variant === "drawer") {
                  handleRequestClose();
                } else {
                  const trimmedTitle = title.trim();
                  if (trimmedTitle && trimmedTitle !== task.title) {
                    onUpdateTask(task.id, { title: trimmedTitle });
                  }
                  if (description !== (task.description || "")) {
                    onUpdateTask(task.id, { description: description || null });
                  }
                }
                onOpenClip(sourceClip);
              }}
              className="px-2 py-0.5 rounded-md bg-primary/15 hover:bg-primary/25 border border-primary/35 text-primary text-[11px] font-medium shrink-0 inline-flex items-center gap-1 cursor-pointer transition-colors"
            >
              <span>{t.tasks.sheet.openClip}</span>
              <ArrowUpRight className="size-2.5" />
            </button>
          </div>
        )}

        {/* Sleek URL Bar */}
        {safeUrl && (
          <div className="px-2.5 py-2 rounded-xl surface-sunken-well flex items-center justify-between gap-2 text-xs">
            <span className="font-mono text-[11px] truncate text-primary select-all">
              {safeUrl}
            </span>
            <a
              href={safeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-2 py-0.5 rounded-md bg-primary/20 hover:bg-primary/30 text-primary text-[11px] font-medium shrink-0 inline-flex items-center gap-1"
            >
              <span>{t.common.open}</span>
              <ExternalLink className="size-2.5" />
            </a>
          </div>
        )}

        {/* Sunken Description Box */}
        <div className="rounded-xl surface-sunken-well focus-within:border-primary/45 transition-colors">
          <textarea
            rows={5}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            onBlur={() => {
              if (description !== (task.description || "")) {
                onUpdateTask(task.id, { description: description || null });
              }
            }}
            placeholder={t.tasks.sheet.descriptionPlaceholder}
            className="w-full bg-transparent px-3 pt-2.5 pb-1.5 text-xs text-foreground/90 placeholder:text-subtle-foreground leading-relaxed outline-none resize-none"
          />
          <div className="px-3 pb-2 flex items-center justify-end">
            <label className="cursor-pointer inline-flex items-center gap-1 text-[11px] text-muted-foreground/70 hover:text-foreground transition-colors">
              <ImageIcon className="size-3" />
              <span>{isUploading ? t.tasks.sheet.uploading : t.tasks.sheet.attachImage}</span>
              <input
                type="file"
                accept="image/*"
                disabled={isUploading}
                onChange={handleImageUpload}
                className="hidden"
              />
            </label>
          </div>
        </div>

        {/* Attachment */}
        {hasImage && (
          <div className="relative rounded-xl overflow-hidden border border-border bg-surface-sunken">
            <StorageImage
              storagePath={task.image_storage_path}
              fallbackUrl={task.image_url}
              alt={task.title}
              className="w-full h-auto max-h-56 object-cover"
              onClick={onOpenImage}
            />
            <div className="px-2.5 py-1.5 flex items-center justify-between bg-surface/90 border-t border-border">
              <span className="text-[11px] font-mono text-muted-foreground">
                {t.tasks.sheet.attachments}
              </span>
              <button
                type="button"
                onClick={handleRemoveImage}
                className="p-1 rounded-md text-muted-foreground hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                title={t.tasks.sheet.removeAttachment}
                aria-label={t.tasks.sheet.removeAttachment}
              >
                <Trash2 className="size-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Minimalist Subtasks */}
        {!task.parent_id && (
          <div className="space-y-2 pt-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>{t.tasks.sheet.subtasks}</span>
              {subtasks.length > 0 && (
                <span className="font-mono tabular-nums">
                  {doneSubtasksCount}/{subtasks.length}
                </span>
              )}
            </div>

            {subtasks.length > 0 && (
              <>
                <div className="h-1.5 rounded-full bg-surface-sunken overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 rounded-full transition-all duration-300"
                    style={{
                      width: `${(doneSubtasksCount / subtasks.length) * 100}%`,
                    }}
                  />
                </div>

                <ul className="flex flex-col space-y-0.5">
                  {subtasks.map((sub) => {
                    const isSubDone = sub.status === "done";
                    return (
                      <li
                        key={sub.id}
                        className="flex min-h-8 items-center gap-2.5 rounded-lg px-2 hover:bg-surface-sunken/70 transition-colors"
                      >
                        <button
                          type="button"
                          onClick={() => onToggleSubtask(sub)}
                          className={`size-4 rounded-full border transition-colors flex items-center justify-center shrink-0 cursor-pointer ${
                            isSubDone
                              ? "bg-emerald-500 border-emerald-500 text-white"
                              : "border-muted-foreground/50 hover:border-foreground"
                          }`}
                          aria-label={isSubDone ? "Mark incomplete" : "Mark complete"}
                        >
                          {isSubDone && <Check className="size-2.5 stroke-[3]" />}
                        </button>

                        <button
                          type="button"
                          onClick={() => onOpenTask(sub)}
                          className={`flex-1 cursor-pointer truncate text-left text-xs ${
                            isSubDone
                              ? "text-muted-foreground line-through"
                              : "text-foreground hover:text-primary"
                          }`}
                        >
                          {sub.title}
                        </button>

                        <button
                          type="button"
                          onClick={() => onDeleteTask(sub)}
                          className="p-1 rounded-md text-muted-foreground/70 hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                          title={t.tasks.sheet.deleteSubtask}
                          aria-label={t.tasks.sheet.deleteSubtask}
                        >
                          <Trash2 className="size-3" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </>
            )}

            <div className="flex h-8 items-center gap-2 px-2.5 rounded-lg bg-surface-sunken/70 border border-border/60">
              <Plus className="size-3.5 text-muted-foreground shrink-0" />
              <input
                type="text"
                value={newSubtaskTitle}
                onChange={(e) => setNewSubtaskTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddSubtaskSubmit();
                  }
                }}
                placeholder={t.tasks.sheet.addSubtask}
                className="flex-1 bg-transparent text-xs outline-none placeholder:text-subtle-foreground text-foreground"
              />
            </div>
          </div>
        )}
      </div>

      {/* Minimalist Footer */}
      <div className="px-4 py-2.5 border-t border-border flex items-center justify-between text-xs shrink-0">
        {sourceClip && folders && onUpdateClipFolder ? (
          <div className="inline-flex items-center gap-1.5 font-mono text-muted-foreground min-w-0">
            <span
              className="size-2 rounded-full shrink-0"
              style={{ backgroundColor: sourceClipFolderColor }}
            />
            <select
              value={sourceClip.folder_id || ""}
              onChange={(e) =>
                onUpdateClipFolder(sourceClip.id, e.target.value || null)
              }
              aria-label={t.tasks.sheet.folder}
              className="bg-transparent text-xs font-mono text-foreground hover:text-primary outline-none cursor-pointer truncate max-w-[160px]"
            >
              <option value="">{t.clips.unfiled}</option>
              {folders.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
          </div>
        ) : (
          <span className="inline-flex items-center gap-1.5 font-mono text-muted-foreground min-w-0">
            <span
              className="size-2 rounded-full shrink-0"
              style={{ backgroundColor: folderColor || "#71717a" }}
            />
            <span className="truncate max-w-[160px]">
              {folderName || t.tasks.sheet.inbox}
            </span>
          </span>
        )}

        <button
          type="button"
          disabled={isDeleting}
          onClick={handleDelete}
          className="text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 px-2 py-1 rounded-lg inline-flex items-center gap-1.5 cursor-pointer transition-colors"
        >
          <Trash2 className="size-3.5" />
          <span>{t.common.delete}</span>
        </button>
      </div>
    </div>
  );

  if (variant === "inline") {
    return panelContent;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-stretch md:justify-end bg-black/65 backdrop-blur-sm overscroll-contain"
      onClick={handleRequestClose}
    >
      {panelContent}
    </div>
  );
};
