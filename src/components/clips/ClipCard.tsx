import React, { useState, useRef, useEffect } from "react";
import {
  Star,
  ExternalLink,
  CheckSquare,
  Trash2,
  Folder as FolderIcon,
  MoreHorizontal,
  Archive,
  Inbox,
  Pencil,
  Check,
  Image as ImageIcon,
} from "lucide-react";
import type { Clip, Folder, Task } from "../../types/database";
import {
  sanitizeExternalUrl,
  getClipVaultState,
  type ClipVaultState,
} from "../../lib/utils";
import { StorageImage } from "../common/StorageImage";
import { useTranslation } from "../../i18n/LanguageContext";

interface ClipCardProps {
  clip: Clip;
  folder?: Folder;
  allFolders: Folder[];
  linkedTask?: Task;
  onToggleFavorite: (clip: Clip) => void;
  onSetVaultState: (clip: Clip, state: ClipVaultState) => void;
  onMoveFolder: (clip: Clip, folderId: string | null) => void;
  onConvertToTask: (clip: Clip) => void;
  onOpenLinkedTask: (task: Task) => void;
  onEdit: (clip: Clip) => void;
  onInspect?: (clip: Clip) => void;
  onDelete: (clip: Clip) => void;
  onOpenImage: (src: string) => void;
}

export const ClipCard: React.FC<ClipCardProps> = ({
  clip,
  folder,
  allFolders,
  linkedTask,
  onToggleFavorite,
  onSetVaultState,
  onMoveFolder,
  onConvertToTask,
  onOpenLinkedTask,
  onEdit,
  onInspect,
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
  const safeUrl = sanitizeExternalUrl(clip.url);
  const vaultState = getClipVaultState(clip.kanban_status);

  return (
    <div
      onClick={() => onInspect?.(clip)}
      className={`relative bg-surface-raised/65 hover:bg-surface-raised rounded-xl p-3 space-y-2.5 border border-border hover:border-border-strong transition-all shadow-[var(--shadow-lens)] ${
        onInspect ? "cursor-pointer" : ""
      } ${menuOpen ? "z-30" : ""}`}
    >
      {/* Top Meta Row */}
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 px-1.5 py-0.5 rounded bg-surface-sunken border border-border text-[10px] font-mono text-primary/90 truncate">
          {clip.kind === "image" && <ImageIcon className="size-3 text-primary shrink-0" />}
          <span className="truncate">{clip.host || (clip.kind === "image" ? "image" : "clip")}</span>
        </span>

        <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            onClick={() => onToggleFavorite(clip)}
            className={`p-1 rounded-lg transition-colors cursor-pointer ${
              clip.is_favorite
                ? "text-amber-400"
                : "text-muted-foreground/40 hover:text-muted-foreground"
            }`}
            aria-label={t.clips.actions.favorite}
          >
            <Star className={`size-3.5 ${clip.is_favorite ? "fill-current" : ""}`} />
          </button>

          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-foreground/[0.06] cursor-pointer"
              aria-label={t.common.moreActions}
            >
              <MoreHorizontal className="size-4" />
            </button>

            {menuOpen && (
              <div className="absolute right-0 top-full mt-1 w-48 rounded-xl border border-border-strong bg-surface-raised shadow-2xl p-1.5 z-40 space-y-0.5 max-h-80 overflow-y-auto">
                <div className="px-2 py-1 text-[10px] font-mono uppercase text-muted-foreground">
                  {t.clips.modal.statusLabel}
                </div>
                {vaultState !== "vault" && (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onSetVaultState(clip, "vault");
                    }}
                    className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs text-foreground hover:bg-foreground/[0.06] text-left cursor-pointer"
                  >
                    <FolderIcon className="size-3 text-emerald-600 dark:text-emerald-400" />
                    <span>
                      {vaultState === "archived"
                        ? t.clips.actions.restoreToVault
                        : t.clips.actions.saveToVault}
                    </span>
                  </button>
                )}
                {vaultState !== "inbox" && (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onSetVaultState(clip, "inbox");
                    }}
                    className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs text-foreground hover:bg-foreground/[0.06] text-left cursor-pointer"
                  >
                    <Inbox className="size-3 text-primary" />
                    <span>{t.clips.actions.moveToInbox}</span>
                  </button>
                )}
                {vaultState !== "archived" && (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onSetVaultState(clip, "archived");
                    }}
                    className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs text-foreground hover:bg-foreground/[0.06] text-left cursor-pointer"
                  >
                    <Archive className="size-3 text-muted-foreground" />
                    <span>{t.clips.actions.archive}</span>
                  </button>
                )}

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
                          : "text-foreground hover:bg-foreground/[0.06]"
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
                            : "text-foreground hover:bg-foreground/[0.06]"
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
                    className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs text-foreground hover:bg-foreground/[0.06] text-left cursor-pointer"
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
                  className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs text-foreground hover:bg-foreground/[0.06] text-left cursor-pointer"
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

      {/* Image Preview (Storage or OG Image) */}
      {hasPreviewImage && (
        <div
          className="rounded-lg overflow-hidden border border-border bg-surface-sunken"
          onClick={(e) => e.stopPropagation()}
        >
          <StorageImage
            storagePath={clip.storage_path}
            fallbackUrl={clip.og_image_url}
            alt={clip.title}
            className="w-full h-32 object-cover hover:scale-[1.02] transition-transform duration-200"
            onClick={(src) => onOpenImage(src)}
          />
        </div>
      )}

      {/* Title */}
      {safeUrl ? (
        <a
          href={safeUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          className="block w-full text-left text-xs font-semibold text-foreground hover:text-primary transition-colors line-clamp-2 leading-snug cursor-pointer"
        >
          {clip.title}
        </a>
      ) : (
        <p className="text-xs font-semibold text-foreground line-clamp-2 leading-snug">
          {clip.title}
        </p>
      )}

      {clip.short_description && (
        <p className="text-[11px] text-muted-foreground line-clamp-2 leading-relaxed">
          {clip.short_description}
        </p>
      )}

      {clip.notes && (
        <p className="text-[11px] text-muted-foreground surface-sunken-well p-2 rounded-lg border-l-2 border-l-primary/60 line-clamp-2">
          {clip.notes}
        </p>
      )}

      {/* Footer: Folder Badge + Touch-Accessible Primary Actions */}
      <div
        className="flex items-center justify-between gap-2 pt-2 border-t border-border"
        onClick={(e) => e.stopPropagation()}
      >
        {folder ? (
          <span
            className="px-2 py-0.5 rounded-md text-[10px] font-medium inline-flex items-center gap-1 max-w-[120px]"
            style={{
              backgroundColor: `${folderColor}20`,
              color: folderColor,
              border: `1px solid ${folderColor}40`,
            }}
          >
            <FolderIcon className="size-2.5 shrink-0" />
            <span className="truncate">{folder.name}</span>
          </span>
        ) : (
          <span className="text-[10px] font-mono text-muted-foreground/60">
            {t.clips.unfiled}
          </span>
        )}

        <div className="flex items-center gap-1 shrink-0">
          {linkedTask ? (
            <button
              type="button"
              onClick={() => onOpenLinkedTask(linkedTask)}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                linkedTask.status === "done"
                  ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-700 dark:text-emerald-400/80 hover:bg-emerald-500/20"
                  : "bg-emerald-500/15 border-emerald-500/30 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/25"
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
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] whitespace-nowrap shrink-0 text-muted-foreground hover:text-foreground hover:bg-foreground/[0.06] transition-colors cursor-pointer"
              title={t.clips.actions.openLink}
            >
              <ExternalLink className="size-3 shrink-0" />
              <span>{t.common.open}</span>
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
        </div>
      </div>
    </div>
  );
};
