import React, { useState, useRef, useEffect } from "react";
import {
  Star,
  ExternalLink,
  CheckSquare,
  Trash2,
  Folder as FolderIcon,
  MoreHorizontal,
  ArrowRight,
  Pencil,
  Check,
  Image as ImageIcon,
  Link2,
} from "lucide-react";
import type { Clip, ClipKanbanStatus, Folder, Task } from "../../types/database";
import { sanitizeExternalUrl } from "../../lib/utils";
import { StorageImage } from "../common/StorageImage";
import { useTranslation } from "../../i18n/LanguageContext";

interface ClipRowProps {
  clip: Clip;
  folder?: Folder;
  allFolders: Folder[];
  linkedTask?: Task;
  onToggleFavorite: (clip: Clip) => void;
  onMoveColumn: (clip: Clip, status: ClipKanbanStatus) => void;
  onMoveFolder: (clip: Clip, folderId: string | null) => void;
  onConvertToTask: (clip: Clip) => void;
  onOpenLinkedTask: (task: Task) => void;
  onEdit: (clip: Clip) => void;
  onDelete: (clip: Clip) => void;
  onOpenImage: (src: string) => void;
}

const COLUMNS: ClipKanbanStatus[] = ["inbox", "reading", "active_projects", "archive"];

export const ClipRow: React.FC<ClipRowProps> = ({
  clip,
  folder,
  allFolders,
  linkedTask,
  onToggleFavorite,
  onMoveColumn,
  onMoveFolder,
  onConvertToTask,
  onOpenLinkedTask,
  onEdit,
  onDelete,
  onOpenImage,
}) => {
  const { t } = useTranslation();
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

  const folderColor = folder?.color || "#8b87ff";
  const hasPreviewImage = Boolean(clip.storage_path || clip.og_image_url);
  const excerpt = clip.short_description?.trim() || clip.notes?.trim() || "";
  const safeUrl = sanitizeExternalUrl(clip.url);

  return (
    <div
      className={`relative flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-surface-raised/60 transition-colors ${
        menuOpen ? "z-30" : ""
      }`}
    >
      {/* Thumbnail or Type Icon */}
      <div className="size-10 rounded-lg overflow-hidden border border-border bg-surface-sunken shrink-0 flex items-center justify-center">
        {hasPreviewImage ? (
          <StorageImage
            storagePath={clip.storage_path}
            fallbackUrl={clip.og_image_url}
            alt={clip.title}
            className="size-10 object-cover"
            onClick={(src) => onOpenImage(src)}
          />
        ) : clip.kind === "image" ? (
          <ImageIcon className="size-4 text-primary" />
        ) : (
          <Link2 className="size-4 text-muted-foreground" />
        )}
      </div>

      {/* Title & Excerpt */}
      <div className="min-w-0 flex-1">
        {safeUrl ? (
          <a
            href={safeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="block w-full text-left text-sm font-medium text-foreground hover:text-primary transition-colors truncate cursor-pointer"
          >
            {clip.title}
          </a>
        ) : (
          <p className="text-sm font-medium text-foreground truncate">{clip.title}</p>
        )}
        <div className="flex items-center gap-2 text-xs text-muted-foreground/80 truncate">
          <span className="font-mono text-[11px] shrink-0">
            {clip.host || (clip.kind === "image" ? "image" : "clip")}
          </span>
          {excerpt && <span className="truncate">- {excerpt}</span>}
        </div>
      </div>

      {/* Folder + Column Status + Touch Actions */}
      <div className="flex items-center gap-1.5 shrink-0">
        {folder && (
          <span
            className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-medium max-w-[110px]"
            style={{
              backgroundColor: `${folderColor}20`,
              color: folderColor,
              border: `1px solid ${folderColor}40`,
            }}
          >
            <FolderIcon className="size-2.5 shrink-0" />
            <span className="truncate">{folder.name}</span>
          </span>
        )}

        <span className="hidden md:inline-flex px-2 py-0.5 rounded-md bg-surface border border-border text-[10px] font-mono text-muted-foreground">
          {t.clips.columns[clip.kanban_status]}
        </span>

        <button
          type="button"
          onClick={() => onToggleFavorite(clip)}
          className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
            clip.is_favorite
              ? "text-amber-400"
              : "text-muted-foreground/40 hover:text-muted-foreground"
          }`}
          aria-label={t.clips.actions.favorite}
        >
          <Star className={`size-3.5 ${clip.is_favorite ? "fill-current" : ""}`} />
        </button>

        {linkedTask ? (
          <button
            type="button"
            onClick={() => onOpenLinkedTask(linkedTask)}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
              linkedTask.status === "done"
                ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400/80 hover:bg-emerald-500/20"
                : "bg-emerald-500/15 border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/25"
            }`}
            title={t.clips.actions.openLinkedTask}
          >
            <Check className="size-3 shrink-0" />
            <span className="hidden sm:inline">
              {linkedTask.status === "done"
                ? `${t.clips.actions.inTasks} (${t.clips.actions.inTasksDone})`
                : t.clips.actions.inTasks}
            </span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onConvertToTask(clip)}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap shrink-0 text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors cursor-pointer"
            title={t.clips.actions.convertToTask}
          >
            <CheckSquare className="size-3 shrink-0" />
            <span className="hidden sm:inline">Task</span>
          </button>
        )}

        {safeUrl && (
          <a
            href={safeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-white/5 transition-colors cursor-pointer"
            title={t.clips.actions.openLink}
            aria-label={t.clips.actions.openLink}
          >
            <ExternalLink className="size-3.5" />
          </a>
        )}

        <button
          type="button"
          onClick={() => onDelete(clip)}
          className="p-1.5 rounded-lg text-muted-foreground/70 hover:text-rose-400 hover:bg-rose-500/10 transition-colors shrink-0 cursor-pointer"
          title={t.clips.actions.deleteClip}
          aria-label={t.clips.actions.deleteClip}
        >
          <Trash2 className="size-3.5" />
        </button>

        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-white/5 cursor-pointer"
            aria-label={t.common.moreActions}
          >
            <MoreHorizontal className="size-4" />
          </button>

          {menuOpen && (
            <div className="absolute right-0 top-full mt-1 w-48 rounded-xl border border-border-strong bg-[#141418] shadow-2xl p-1.5 z-40 space-y-0.5 max-h-80 overflow-y-auto">
              <div className="px-2 py-1 text-[10px] font-mono uppercase text-muted-foreground">
                {t.clips.actions.moveTo}
              </div>
              {COLUMNS.filter((c) => c !== clip.kanban_status).map((col) => (
                <button
                  key={col}
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onMoveColumn(clip, col);
                  }}
                  className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs text-foreground hover:bg-white/5 text-left cursor-pointer"
                >
                  <ArrowRight className="size-3 text-primary" />
                  <span>{t.clips.columns[col]}</span>
                </button>
              ))}

              {allFolders.length > 0 && (
                <>
                  <div className="h-px bg-border my-1" />
                  <div className="px-2 py-1 text-[10px] font-mono uppercase text-muted-foreground">
                    {t.clips.actions.changeFolder}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onMoveFolder(clip, null);
                    }}
                    className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs text-left cursor-pointer ${
                      !clip.folder_id
                        ? "bg-primary/15 text-primary"
                        : "text-foreground hover:bg-white/5"
                    }`}
                  >
                    <FolderIcon className="size-3 text-muted-foreground" />
                    <span>{t.clips.unfiled}</span>
                  </button>
                  {allFolders.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onMoveFolder(clip, f.id);
                      }}
                      className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs text-left cursor-pointer ${
                        clip.folder_id === f.id
                          ? "bg-primary/15 text-primary"
                          : "text-foreground hover:bg-white/5"
                      }`}
                    >
                      <FolderIcon className="size-3 shrink-0" style={{ color: f.color }} />
                      <span className="truncate">{f.name}</span>
                    </button>
                  ))}
                </>
              )}

              <div className="h-px bg-border my-1" />
              {linkedTask && (
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onConvertToTask(clip);
                  }}
                  className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs text-foreground hover:bg-white/5 text-left cursor-pointer"
                >
                  <CheckSquare className="size-3.5 text-primary" />
                  <span>{t.clips.actions.convertAgain}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onEdit(clip);
                }}
                className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs text-foreground hover:bg-white/5 text-left cursor-pointer"
              >
                <Pencil className="size-3.5 text-muted-foreground" />
                <span>{t.clips.actions.editClip}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onDelete(clip);
                }}
                className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs text-rose-400 hover:bg-rose-500/10 text-left cursor-pointer"
              >
                <Trash2 className="size-3.5" />
                <span>{t.clips.actions.deleteClip}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
