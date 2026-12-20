import React from "react";
import {
  Star,
  Archive,
  Check,
  CheckSquare,
  Folder as FolderIcon,
  Image as ImageIcon,
} from "lucide-react";
import type { Clip, Folder, Task } from "../../types/database";
import { sanitizeExternalUrl } from "../../lib/utils";
import { StorageImage } from "../common/StorageImage";
import { useTranslation } from "../../i18n/LanguageContext";

interface ClipInboxCardProps {
  clip: Clip;
  folder?: Folder;
  allFolders: Folder[];
  linkedTask?: Task;
  isSelected?: boolean;
  onSelect: (clip: Clip) => void;
  onToggleFavorite: (clip: Clip) => void;
  onFileToFolder: (clip: Clip, folderId: string) => void;
  onKeepInVault: (clip: Clip) => void;
  onSendToTask: (clip: Clip) => void;
  onOpenLinkedTask: (task: Task) => void;
  onArchive: (clip: Clip) => void;
  onOpenImage: (src: string) => void;
}

export const ClipInboxCard: React.FC<ClipInboxCardProps> = ({
  clip,
  folder,
  allFolders,
  linkedTask,
  isSelected = false,
  onSelect,
  onToggleFavorite,
  onFileToFolder,
  onKeepInVault,
  onSendToTask,
  onOpenLinkedTask,
  onArchive,
  onOpenImage,
}) => {
  const { t } = useTranslation();
  const folderColor = folder?.color || "#71717a";
  const hasPreviewImage = Boolean(clip.storage_path || clip.og_image_url);
  const safeUrl = sanitizeExternalUrl(clip.url);
  const hostLabel = clip.host || (clip.kind === "image" ? "image" : "clip");

  return (
    <div
      role="button"
      tabIndex={0}
      data-clip-row-id={clip.id}
      onClick={() => onSelect(clip)}
      onKeyDown={(e) => {
        if (e.key === "Enter" && e.target === e.currentTarget) {
          onSelect(clip);
        }
      }}
      className={`liquid-lens rounded-2xl p-3 sm:p-3.5 space-y-2.5 border transition-colors cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-primary/50 ${
        isSelected
          ? "lg:border-primary/45 lg:bg-primary/[0.08] dark:lg:bg-primary/[0.12]"
          : "border-border hover:border-border-strong"
      }`}
    >
      {/* Top Content Row */}
      <div className="flex items-start gap-3">
        {hasPreviewImage ? (
          <div
            className="size-12 sm:size-14 rounded-xl overflow-hidden border border-border bg-surface-sunken shrink-0"
            onClick={(e) => e.stopPropagation()}
          >
            <StorageImage
              storagePath={clip.storage_path}
              fallbackUrl={clip.og_image_url}
              alt={clip.title}
              className="size-full object-cover"
              onClick={onOpenImage}
            />
          </div>
        ) : clip.kind === "image" ? (
          <div className="size-12 sm:size-14 rounded-xl border border-border bg-surface-sunken shrink-0 flex items-center justify-center">
            <ImageIcon className="size-4 text-primary" />
          </div>
        ) : null}

        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0 text-[11px] font-mono">
              <span
                className="size-2 rounded-full shrink-0"
                style={{ backgroundColor: folderColor }}
              />
              {safeUrl ? (
                <a
                  href={safeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="text-primary hover:underline truncate"
                >
                  {hostLabel}
                </a>
              ) : (
                <span className="text-primary truncate">{hostLabel}</span>
              )}
              <span className="text-muted-foreground/60 shrink-0">·</span>
              <span className="text-muted-foreground truncate">
                {folder?.name || t.clips.unfiled}
              </span>
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleFavorite(clip);
              }}
              className={`p-1 rounded-lg transition-colors shrink-0 cursor-pointer ${
                clip.is_favorite
                  ? "text-amber-500 dark:text-amber-400"
                  : "text-muted-foreground/40 hover:text-muted-foreground"
              }`}
              aria-label={t.clips.actions.favorite}
            >
              <Star className={`size-3.5 ${clip.is_favorite ? "fill-current" : ""}`} />
            </button>
          </div>

          <p className="text-[13px] sm:text-xs font-semibold text-foreground line-clamp-2 leading-snug">
            {clip.title}
          </p>

          {clip.short_description && (
            <p className="text-[11px] text-muted-foreground line-clamp-1 leading-relaxed">
              {clip.short_description}
            </p>
          )}
        </div>
      </div>

      {/* Always-Visible 1-Tap Triage Bar */}
      <div
        className="pt-2 border-t border-border/80 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 sm:pb-0 min-w-0">
          {allFolders.length > 0 && (
            <span className="hidden sm:inline text-[10px] font-mono uppercase tracking-wider text-muted-foreground/75 shrink-0">
              {t.clips.triage.fileTo}:
            </span>
          )}
          {allFolders.map((f) => {
            const isCurrent = clip.folder_id === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => onFileToFolder(clip, f.id)}
                className={`px-2 py-1 rounded-lg text-[11px] inline-flex items-center gap-1.5 shrink-0 border transition-colors cursor-pointer ${
                  isCurrent
                    ? "bg-primary/10 border-primary/40 text-foreground font-medium"
                    : "bg-surface-sunken hover:bg-surface-raised border-border hover:border-border-strong text-foreground"
                }`}
              >
                <span
                  className="size-1.5 rounded-full shrink-0"
                  style={{ backgroundColor: f.color }}
                />
                <span>{f.name}</span>
              </button>
            );
          })}
          {(allFolders.length === 0 || !clip.folder_id) && (
            <button
              type="button"
              onClick={() => onKeepInVault(clip)}
              className="px-2 py-1 rounded-lg text-[11px] inline-flex items-center gap-1 shrink-0 bg-surface-sunken hover:bg-surface-raised border border-border hover:border-border-strong text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
              title={t.clips.actions.saveToVault}
            >
              <FolderIcon className="size-3 shrink-0" />
              <span>{t.clips.triage.keepInVault}</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:flex items-center gap-1.5 shrink-0">
          {linkedTask ? (
            <button
              type="button"
              onClick={() => onOpenLinkedTask(linkedTask)}
              className={`inline-flex items-center justify-center gap-1 px-2.5 py-1.5 sm:py-1 rounded-lg text-[11px] font-medium whitespace-nowrap border transition-colors cursor-pointer ${
                linkedTask.status === "done"
                  ? "bg-emerald-500/10 border-emerald-500/25 text-emerald-700 dark:text-emerald-400/85 hover:bg-emerald-500/20"
                  : "bg-emerald-500/15 border-emerald-500/35 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/25"
              }`}
              title={t.clips.actions.openLinkedTask}
            >
              <Check className="size-3 shrink-0" />
              <span>
                {linkedTask.status === "done"
                  ? t.clips.actions.inTasksDone
                  : t.clips.actions.inTasks}
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onSendToTask(clip)}
              className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 sm:py-1 rounded-lg text-[11px] font-medium whitespace-nowrap bg-primary/15 hover:bg-primary/25 border border-primary/35 text-primary transition-colors cursor-pointer"
            >
              <CheckSquare className="size-3 shrink-0" />
              <span>{t.clips.triage.sendToTasks}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onArchive(clip)}
            className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 sm:py-1 rounded-lg text-[11px] font-medium whitespace-nowrap bg-surface-sunken hover:bg-surface-raised border border-border text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
          >
            <Archive className="size-3 shrink-0" />
            <span>{t.clips.actions.archive}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
