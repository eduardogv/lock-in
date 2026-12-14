import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  X,
  Trash2,
  Star,
  ExternalLink,
  Check,
  CheckSquare,
  Plus,
} from "lucide-react";
import type { Clip, ClipKanbanStatus, Folder, Task } from "../../types/database";
import { sanitizeExternalUrl } from "../../lib/utils";
import { useTranslation } from "../../i18n/LanguageContext";
import { StorageImage } from "../common/StorageImage";

interface ClipDetailSheetProps {
  clip: Clip | null;
  folders: Folder[];
  linkedTask?: Task;
  isOpen: boolean;
  variant?: "drawer" | "inline";
  onClose: () => void;
  onUpdateClip: (id: string, updates: Partial<Clip>) => void;
  onToggleFavorite: (clip: Clip) => void;
  onConvertToTask: (clip: Clip) => void;
  onOpenLinkedTask: (task: Task) => void;
  onDelete: (clip: Clip) => Promise<void> | void;
  onOpenImage: (src: string) => void;
}

function getColumnDotColor(status: ClipKanbanStatus): string {
  switch (status) {
    case "reading":
      return "#06b6d4";
    case "active_projects":
      return "#f59e0b";
    case "archive":
      return "#10b981";
    default:
      return "#8b87ff";
  }
}

export const ClipDetailSheet: React.FC<ClipDetailSheetProps> = ({
  clip,
  folders,
  linkedTask,
  isOpen,
  variant = "drawer",
  onClose,
  onUpdateClip,
  onToggleFavorite,
  onConvertToTask,
  onOpenLinkedTask,
  onDelete,
  onOpenImage,
}) => {
  const { t } = useTranslation();
  const titleRef = useRef<HTMLTextAreaElement>(null);
  const dragZoneRef = useRef<HTMLDivElement>(null);
  const dragStartYRef = useRef(0);
  const dragStartTimeRef = useRef(0);
  const isDraggingRef = useRef(false);
  const dragOffsetRef = useRef(0);

  const [title, setTitle] = useState("");
  const [shortDescription, setShortDescription] = useState("");
  const [notes, setNotes] = useState("");
  const [kanbanStatus, setKanbanStatus] = useState<ClipKanbanStatus>("inbox");
  const [folderId, setFolderId] = useState<string>("");
  const [isDeleting, setIsDeleting] = useState(false);
  const [dragOffset, setDragOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    if (clip) {
      setTitle(clip.title || "");
      setShortDescription(clip.short_description || "");
      setNotes(clip.notes || "");
      setKanbanStatus(clip.kanban_status || "inbox");
      setFolderId(clip.folder_id || "");
    }
  }, [clip]);

  useEffect(() => {
    dragOffsetRef.current = 0;
    isDraggingRef.current = false;
    setDragOffset(0);
    setIsDragging(false);
  }, [isOpen, clip?.id]);

  useEffect(() => {
    const el = titleRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [title, isOpen, clip?.id]);

  const flushPendingEdits = useCallback(() => {
    if (!clip) return;
    const updates: Partial<Clip> = {};
    const trimmedTitle = title.trim();
    if (trimmedTitle && trimmedTitle !== clip.title) {
      updates.title = trimmedTitle;
    }
    const nextDesc = shortDescription.trim() || null;
    if (nextDesc !== (clip.short_description || null)) {
      updates.short_description = nextDesc;
    }
    const nextNotes = notes.trim() || null;
    if (nextNotes !== (clip.notes || null)) {
      updates.notes = nextNotes;
    }
    if (Object.keys(updates).length > 0) {
      onUpdateClip(clip.id, updates);
    }
  }, [clip, title, shortDescription, notes, onUpdateClip]);

  const handleRequestClose = useCallback(() => {
    flushPendingEdits();
    dragOffsetRef.current = 0;
    isDraggingRef.current = false;
    setDragOffset(0);
    setIsDragging(false);
    onClose();
  }, [flushPendingEdits, onClose]);

  useEffect(() => {
    if (variant === "inline" || !isOpen || !clip) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        handleRequestClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [variant, isOpen, clip, handleRequestClose]);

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

  if (!isOpen || !clip) return null;

  const activeFolder = folderId ? folders.find((f) => f.id === folderId) : undefined;
  const safeUrl = sanitizeExternalUrl(clip.url);
  const hasPreviewImage = Boolean(clip.storage_path || clip.og_image_url);

  const handleDeleteClick = async () => {
    setIsDeleting(true);
    try {
      await onDelete(clip);
    } finally {
      setIsDeleting(false);
    }
  };

  const headerBar = (
    <div className="px-4 py-2.5 border-b border-border flex items-center justify-between gap-2 shrink-0">
      <div className="flex items-center gap-1.5 min-w-0">
        <span
          className="size-2 rounded-full shrink-0"
          style={{ backgroundColor: getColumnDotColor(kanbanStatus) }}
        />
        <select
          value={kanbanStatus}
          onChange={(e) => {
            const next = e.target.value as ClipKanbanStatus;
            setKanbanStatus(next);
            onUpdateClip(clip.id, { kanban_status: next });
          }}
          aria-label={t.clips.modal.columnLabel}
          className="text-xs font-mono text-muted-foreground hover:text-foreground bg-transparent outline-none cursor-pointer"
        >
          <option value="inbox">{t.clips.columns.inbox}</option>
          <option value="reading">{t.clips.columns.reading}</option>
          <option value="active_projects">{t.clips.columns.active_projects}</option>
          <option value="archive">{t.clips.columns.archive}</option>
        </select>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={() => onToggleFavorite(clip)}
          className={`inline-flex items-center gap-1 px-2 py-1 rounded-md border text-[11px] font-medium transition-colors cursor-pointer ${
            clip.is_favorite
              ? "bg-amber-500/15 border-amber-500/35 text-amber-700 dark:text-amber-300"
              : "bg-surface-sunken border-border text-muted-foreground hover:text-foreground"
          }`}
          aria-label={t.clips.actions.favorite}
        >
          <Star className={`size-3 ${clip.is_favorite ? "fill-current" : ""}`} />
          <span>{t.clips.favorites}</span>
        </button>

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
        {/* Editable Title */}
        <textarea
          ref={titleRef}
          rows={1}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onBlur={() => {
            const trimmed = title.trim();
            if (trimmed && trimmed !== clip.title) {
              onUpdateClip(clip.id, { title: trimmed });
            }
          }}
          placeholder={t.clips.modal.titlePlaceholder}
          className="w-full bg-transparent text-sm font-semibold text-foreground outline-none resize-none overflow-hidden leading-snug tracking-tight"
        />

        {/* Preview Image (Storage or OG Image) */}
        {hasPreviewImage && (
          <div className="rounded-xl overflow-hidden border border-border bg-surface-sunken">
            <StorageImage
              storagePath={clip.storage_path}
              fallbackUrl={clip.og_image_url}
              alt={clip.title}
              className="w-full h-auto max-h-52 object-cover"
              onClick={onOpenImage}
            />
          </div>
        )}

        {/* 2-Column Sunken Meta Tiles: Folder + Task Link */}
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="p-2.5 rounded-xl surface-sunken-well">
            <div className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground/75">
              {t.clips.modal.folderLabel}
            </div>
            <div className="mt-1 flex items-center gap-1.5">
              <span
                className="size-2 rounded-full shrink-0"
                style={{ backgroundColor: activeFolder?.color || "#71717a" }}
              />
              <select
                value={folderId}
                onChange={(e) => {
                  const next = e.target.value;
                  setFolderId(next);
                  onUpdateClip(clip.id, { folder_id: next || null });
                }}
                aria-label={t.clips.modal.folderLabel}
                className="w-full min-w-0 bg-transparent text-xs font-mono text-foreground outline-none cursor-pointer truncate"
              >
                <option value="">{t.clips.unfiled}</option>
                {folders.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="p-2.5 rounded-xl surface-sunken-well flex flex-col justify-between">
            <div className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground/75">
              {t.tasks.title}
            </div>
            <div className="mt-1 flex items-center gap-1.5 flex-wrap">
              {linkedTask ? (
                <>
                  <button
                    type="button"
                    onClick={() => onOpenLinkedTask(linkedTask)}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium border transition-colors cursor-pointer ${
                      linkedTask.status === "done"
                        ? "bg-emerald-500/10 border-emerald-500/25 text-emerald-700 dark:text-emerald-400/85 hover:bg-emerald-500/20"
                        : "bg-emerald-500/15 border-emerald-500/35 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/25"
                    }`}
                    title={t.clips.actions.openLinkedTask}
                  >
                    <Check className="size-3 shrink-0" />
                    <span>
                      {linkedTask.status === "done"
                        ? `${t.clips.actions.inTasks} (${t.clips.actions.inTasksDone})`
                        : t.clips.actions.inTasks}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onConvertToTask(clip)}
                    className="p-1 rounded-md text-muted-foreground/75 hover:text-primary hover:bg-primary/10 transition-colors cursor-pointer"
                    title={t.clips.actions.convertAgain}
                    aria-label={t.clips.actions.convertAgain}
                  >
                    <Plus className="size-3" />
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => onConvertToTask(clip)}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:text-primary-hover transition-colors cursor-pointer"
                >
                  <CheckSquare className="size-3 shrink-0" />
                  <span>{t.clips.actions.convertToTask}</span>
                </button>
              )}
            </div>
          </div>
        </div>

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

        {/* Sunken Summary / Description Box */}
        <div className="rounded-xl surface-sunken-well focus-within:border-primary/45 transition-colors">
          <div className="px-3 pt-2 text-[10px] font-mono uppercase tracking-wider text-muted-foreground/70">
            {t.clips.modal.shortDescLabel}
          </div>
          <textarea
            rows={2}
            value={shortDescription}
            onChange={(e) => setShortDescription(e.target.value)}
            onBlur={() => {
              const next = shortDescription.trim() || null;
              if (next !== (clip.short_description || null)) {
                onUpdateClip(clip.id, { short_description: next });
              }
            }}
            placeholder={t.clips.modal.shortDescPlaceholder}
            className="w-full bg-transparent px-3 pt-1 pb-2.5 text-xs text-foreground/90 placeholder:text-subtle-foreground leading-relaxed outline-none resize-none"
          />
        </div>

        {/* Sunken Personal Notes Box */}
        <div className="rounded-xl surface-sunken-well focus-within:border-primary/45 transition-colors">
          <div className="px-3 pt-2 text-[10px] font-mono uppercase tracking-wider text-muted-foreground/70">
            {t.clips.modal.notesLabel}
          </div>
          <textarea
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            onBlur={() => {
              const next = notes.trim() || null;
              if (next !== (clip.notes || null)) {
                onUpdateClip(clip.id, { notes: next });
              }
            }}
            placeholder={t.clips.modal.notesPlaceholder}
            className="w-full bg-transparent px-3 pt-1 pb-2.5 text-xs text-foreground/90 placeholder:text-subtle-foreground leading-relaxed outline-none resize-none"
          />
        </div>
      </div>

      {/* Minimalist Footer */}
      <div className="px-4 py-2.5 border-t border-border flex items-center justify-between text-xs shrink-0">
        <span className="inline-flex items-center gap-1.5 font-mono text-muted-foreground min-w-0">
          <span
            className="size-2 rounded-full shrink-0"
            style={{ backgroundColor: activeFolder?.color || "#71717a" }}
          />
          <span className="truncate max-w-[160px]">
            {activeFolder?.name || t.clips.unfiled}
          </span>
        </span>

        <button
          type="button"
          disabled={isDeleting}
          onClick={handleDeleteClick}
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
