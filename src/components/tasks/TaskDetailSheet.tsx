import React, { useState, useEffect } from "react";
import {
  X,
  Trash2,
  Calendar,
  Signal,
  Folder,
  Hash,
  Image as ImageIcon,
  Plus,
  Check,
  Circle,
  Clock,
  ArrowUpLeft,
  ExternalLink,
} from "lucide-react";
import type { Task, Priority, TaskStatus } from "../../types/database";
import { uploadMediaFile, removeMediaFile } from "../../lib/storage";
import { detectFirstUrl, sanitizeExternalUrl } from "../../lib/utils";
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
  onClose: () => void;
  onUpdateTask: (id: string, updates: Partial<Task>) => Promise<void>;
  onDeleteTask: (task: Task) => Promise<void>;
  onOpenTask: (task: Task) => void;
  onCreateSubtask: (parentId: string, title: string) => Promise<void>;
  onToggleSubtask: (subtask: Task) => Promise<void>;
  onOpenImage: (src: string) => void;
}

export const TaskDetailSheet: React.FC<TaskDetailSheetProps> = ({
  task,
  allTasks,
  availableTags,
  isOpen,
  variant = "drawer",
  folderName,
  folderColor,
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

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<TaskStatus>("todo");
  const [priority, setPriority] = useState<Priority>("none");
  const [dueDate, setDueDate] = useState("");
  const [dueTime, setDueTime] = useState("");
  const [newSubtaskTitle, setNewSubtaskTitle] = useState("");
  const [isAddingTag, setIsAddingTag] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    if (task) {
      setTitle(task.title || "");
      setDescription(task.description || "");
      setStatus(task.status || "todo");
      setPriority(task.priority || "none");
      setDueDate(task.due_date || "");
      setDueTime(task.due_time ? task.due_time.slice(0, 5) : "");
      setIsAddingTag(false);
    }
  }, [task]);

  useEffect(() => {
    if (variant === "inline" || !isOpen || !task) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (title.trim() && title !== task.title) {
          onUpdateTask(task.id, { title: title.trim() });
        }
        if (description !== (task.description || "")) {
          onUpdateTask(task.id, { description: description || null });
        }
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [variant, isOpen, onClose, title, description, task, onUpdateTask]);

  if (!isOpen || !task) return null;

  const subtasks = allTasks.filter((item) => item.parent_id === task.id);
  const doneSubtasksCount = subtasks.filter((item) => item.status === "done").length;
  const parentTask = task.parent_id ? allTasks.find((item) => item.id === task.parent_id) : null;
  const detectedUrl = detectFirstUrl(description || task.description);
  const safeUrl = sanitizeExternalUrl(detectedUrl);
  const hasImage = Boolean(task.image_storage_path || task.image_url);
  const isDone = status === "done";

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

  const panelContent = (
    <div
      className={
        variant === "inline"
          ? "w-full liquid-lens-raised rounded-2xl border border-border-strong shadow-xl flex flex-col overflow-hidden max-h-[calc(100dvh-10rem)]"
          : "w-full md:max-w-lg h-[92dvh] md:h-full rounded-t-2xl md:rounded-none bg-[#16161b] border-t md:border-t-0 md:border-l border-border-strong shadow-2xl flex flex-col overflow-hidden pb-safe"
      }
      onClick={(e) => e.stopPropagation()}
    >
      {/* Header */}
      <div className="flex h-12 shrink-0 items-center justify-between border-b border-border px-5">
        {parentTask ? (
          <button
            type="button"
            onClick={() => onOpenTask(parentTask)}
            className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground font-mono transition-colors cursor-pointer"
          >
            <ArrowUpLeft className="size-3.5" />
            <span className="truncate max-w-[220px]">{parentTask.title}</span>
          </button>
        ) : (
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-mono">
            <Folder
              className="size-3.5"
              style={{ color: folderColor || undefined }}
            />
            <span className="text-foreground font-medium">
              {folderName || t.tasks.sheet.inbox}
            </span>
          </div>
        )}

        {variant === "drawer" && (
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-surface transition-colors cursor-pointer"
            aria-label={t.common.close}
          >
            <X className="size-4" />
          </button>
        )}
      </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-6">
          <div className="flex items-start gap-3">
            <button
              type="button"
              onClick={() => {
                const nextStatus: TaskStatus = isDone ? "todo" : "done";
                setStatus(nextStatus);
                onUpdateTask(task.id, { status: nextStatus });
              }}
              className={`mt-1.5 size-5 sm:size-4 rounded-full border transition-all flex items-center justify-center shrink-0 cursor-pointer ${
                isDone
                  ? "bg-emerald-500 border-emerald-500 text-background"
                  : status === "in_progress"
                  ? "border-blue-400 bg-blue-400/10"
                  : "border-muted-foreground/50 hover:border-foreground"
              }`}
              aria-label="Toggle task status"
            >
              {isDone && <Check className="size-3 stroke-[3]" />}
            </button>

            <textarea
              rows={2}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onBlur={() => {
                if (title.trim() && title.trim() !== task.title) {
                  onUpdateTask(task.id, { title: title.trim() });
                }
              }}
              placeholder={t.tasks.modal.titlePlaceholder}
              className={`w-full bg-transparent text-lg font-semibold text-foreground outline-none resize-none leading-snug tracking-tight ${
                isDone ? "line-through text-muted-foreground decoration-muted-foreground/50" : ""
              }`}
            />
          </div>

          {/* Properties Grid */}
          <div className="grid grid-cols-[7rem_1fr] items-center gap-y-3 gap-x-2 text-xs py-3 border-y border-border">
            <span className="flex items-center gap-2 text-muted-foreground">
              <Circle className="size-3.5" />
              <span>{t.tasks.sheet.status}</span>
            </span>
            <select
              value={status}
              onChange={(e) => {
                const next = e.target.value as TaskStatus;
                setStatus(next);
                onUpdateTask(task.id, { status: next });
              }}
              className="w-fit px-2.5 py-1.5 rounded-lg bg-surface border border-border text-xs text-foreground outline-none focus:border-primary cursor-pointer"
            >
              <option value="todo">{t.tasks.statuses.todo}</option>
              <option value="in_progress">{t.tasks.statuses.in_progress}</option>
              <option value="review">{t.tasks.statuses.review}</option>
              <option value="done">{t.tasks.statuses.done}</option>
            </select>

            <span className="flex items-center gap-2 text-muted-foreground">
              <Signal className="size-3.5" />
              <span>{t.tasks.sheet.priority}</span>
            </span>
            <select
              value={priority}
              onChange={(e) => {
                const next = e.target.value as Priority;
                setPriority(next);
                onUpdateTask(task.id, { priority: next });
              }}
              className="w-fit px-2.5 py-1.5 rounded-lg bg-surface border border-border text-xs text-foreground outline-none focus:border-primary cursor-pointer"
            >
              <option value="none">{t.tasks.priorities.none}</option>
              <option value="low">{t.tasks.priorities.low}</option>
              <option value="medium">{t.tasks.priorities.medium}</option>
              <option value="high">{t.tasks.priorities.high}</option>
              <option value="urgent">{t.tasks.priorities.urgent}</option>
            </select>

            <span className="flex items-center gap-2 text-muted-foreground">
              <Calendar className="size-3.5" />
              <span>{t.tasks.sheet.dueDate}</span>
            </span>
            <div className="flex items-center gap-2 flex-wrap">
              <input
                type="date"
                value={dueDate}
                onChange={(e) => {
                  const val = e.target.value;
                  setDueDate(val);
                  onUpdateTask(task.id, { due_date: val || null });
                }}
                className="px-2.5 py-1 rounded-lg bg-surface border border-border text-xs text-foreground outline-none focus:border-primary font-mono"
              />
              <input
                type="time"
                value={dueTime}
                onChange={(e) => {
                  const val = e.target.value;
                  setDueTime(val);
                  onUpdateTask(task.id, { due_time: val || null });
                }}
                aria-label={t.tasks.sheet.dueTime}
                className="px-2.5 py-1 rounded-lg bg-surface border border-border text-xs text-foreground outline-none focus:border-primary font-mono"
              />
            </div>

            <span className="flex items-center gap-2 text-muted-foreground">
              <Hash className="size-3.5" />
              <span>{t.tasks.sheet.tags}</span>
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {(task.tags || []).map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-surface border border-border text-2xs font-mono text-muted-foreground"
                >
                  #{tag}
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateTask(task.id, {
                        tags: (task.tags || []).filter((item) => item !== tag),
                      })
                    }
                    className="hover:text-foreground cursor-pointer"
                  >
                    <X className="size-2.5" />
                  </button>
                </span>
              ))}

              {isAddingTag ? (
                <div className="w-44">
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
                  className="px-2 py-0.5 rounded bg-surface/60 hover:bg-surface border border-dashed border-border text-2xs font-mono text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                >
                  {t.tasks.sheet.addTag}
                </button>
              )}
            </div>
          </div>

          {/* Description */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-foreground">
                {t.tasks.sheet.description}
              </span>
              <label className="cursor-pointer flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors">
                <ImageIcon className="size-3.5" />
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

            {safeUrl && (
              <div className="flex items-center justify-between p-3 rounded-xl bg-surface/70 border border-border gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <ExternalLink className="size-4 text-primary shrink-0" />
                  <span className="text-xs font-mono text-foreground truncate select-all">
                    {safeUrl}
                  </span>
                </div>
                <a
                  href={safeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-lg bg-primary/15 hover:bg-primary/25 text-primary text-xs font-medium shrink-0 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <span>{t.tasks.sheet.openLink}</span>
                  <ExternalLink className="size-3" />
                </a>
              </div>
            )}

            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              onBlur={() => {
                if (description !== (task.description || "")) {
                  onUpdateTask(task.id, { description: description || null });
                }
              }}
              placeholder={t.tasks.sheet.descriptionPlaceholder}
              className="w-full rounded-xl bg-[#131317] border border-border p-3 text-xs text-foreground placeholder:text-subtle-foreground leading-relaxed outline-none focus:border-primary/50 resize-none"
            />
          </div>

          {/* Attachment */}
          {hasImage && (
            <div className="space-y-2">
              <span className="text-xs font-semibold text-foreground">
                {t.tasks.sheet.attachments}
              </span>
              <div className="relative rounded-2xl overflow-hidden border border-border max-w-sm bg-surface-sunken">
                <StorageImage
                  storagePath={task.image_storage_path}
                  fallbackUrl={task.image_url}
                  alt={task.title}
                  className="w-full h-auto max-h-64 object-cover"
                  onClick={onOpenImage}
                />
                <div className="p-2 flex items-center justify-between bg-surface/90 border-t border-border">
                  <span className="text-2xs font-mono text-muted-foreground">
                    {t.tasks.sheet.attachments}
                  </span>
                  <button
                    type="button"
                    onClick={handleRemoveImage}
                    className="p-1.5 rounded-lg text-muted-foreground hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                    title={t.tasks.sheet.removeAttachment}
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Subtasks */}
          {!task.parent_id && (
            <div className="space-y-2 pt-2">
              <div className="flex items-center gap-3">
                <span className="text-xs font-medium text-muted-foreground">
                  {t.tasks.sheet.subtasks}
                </span>
                {subtasks.length > 0 && (
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground font-mono tabular-nums">
                      {doneSubtasksCount}/{subtasks.length}
                    </span>
                    <div className="w-16 h-1.5 rounded-full bg-surface overflow-hidden border border-border">
                      <div
                        className="h-full bg-emerald-500 rounded-full transition-all duration-300"
                        style={{
                          width: `${(doneSubtasksCount / subtasks.length) * 100}%`,
                        }}
                      />
                    </div>
                  </div>
                )}
              </div>

              {subtasks.length > 0 && (
                <ul className="flex flex-col space-y-1">
                  {subtasks.map((sub) => {
                    const isSubDone = sub.status === "done";
                    return (
                      <li
                        key={sub.id}
                        className="flex min-h-9 items-center gap-3 rounded-lg px-2 hover:bg-surface/50 transition-colors"
                      >
                        <button
                          type="button"
                          onClick={() => onToggleSubtask(sub)}
                          className={`size-4 rounded-full border transition-all flex items-center justify-center shrink-0 cursor-pointer ${
                            isSubDone
                              ? "bg-emerald-500 border-emerald-500 text-background"
                              : "border-muted-foreground/50 hover:border-foreground"
                          }`}
                        >
                          {isSubDone && <Check className="size-2.5 stroke-[3]" />}
                        </button>

                        <button
                          type="button"
                          onClick={() => onOpenTask(sub)}
                          className={`flex-1 cursor-pointer truncate text-left text-sm ${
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
                          className="p-1.5 rounded-lg text-muted-foreground/70 hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                          title={t.tasks.sheet.deleteSubtask}
                          aria-label={t.tasks.sheet.deleteSubtask}
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}

              <div className="mt-1 flex h-9 items-center gap-3 px-2 rounded-lg bg-surface/40 border border-border/60">
                <Plus className="size-4 text-muted-foreground shrink-0" />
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
                  className="flex-1 bg-transparent text-sm outline-none placeholder:text-subtle-foreground text-foreground"
                />
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="h-12 shrink-0 border-t border-border px-6 flex items-center justify-between text-2xs text-muted-foreground font-mono bg-[#141418]">
          <span className="flex items-center gap-1.5">
            <Clock className="size-3 text-muted-foreground/60" />
            <span>
              {t.tasks.sheet.createdAt}{" "}
              {new Date(task.created_at).toLocaleDateString()}
            </span>
          </span>

          <button
            type="button"
            disabled={isDeleting}
            onClick={handleDelete}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-muted-foreground hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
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
      className="fixed inset-0 z-50 flex items-end md:items-stretch md:justify-end bg-black/65 backdrop-blur-sm"
      onClick={onClose}
    >
      {panelContent}
    </div>
  );
};
