import React from "react";
import { Star, Check, Image as ImageIcon } from "lucide-react";
import type { Clip, Folder, Task } from "../../types/database";
import { sanitizeExternalUrl } from "../../lib/utils";
import { StorageImage } from "../common/StorageImage";
import { useTranslation } from "../../i18n/LanguageContext";

interface ClipRowProps {
  clip: Clip;
  folder?: Folder;
  linkedTask?: Task;
  isSelected?: boolean;
  onToggleFavorite: (clip: Clip) => void;
  onOpen: (clip: Clip) => void;
  onOpenLinkedTask: (task: Task) => void;
}

export const ClipRow: React.FC<ClipRowProps> = ({
  clip,
  folder,
  linkedTask,
  isSelected = false,
  onToggleFavorite,
  onOpen,
  onOpenLinkedTask,
}) => {
  const { t } = useTranslation();
  const folderColor = folder?.color || "#52525b";
  const hasPreviewImage = Boolean(clip.storage_path || clip.og_image_url);
  const safeUrl = sanitizeExternalUrl(clip.url);
  const hostLabel = clip.host || (clip.kind === "image" ? "image" : null);

  return (
    <div
      role="button"
      tabIndex={0}
      data-clip-row-id={clip.id}
      onClick={() => onOpen(clip)}
      onKeyDown={(e) => {
        if (e.key === "Enter" && e.target === e.currentTarget) {
          onOpen(clip);
        }
      }}
      className={`flex items-center gap-2.5 px-2.5 lg:px-3 py-2.5 lg:py-2 rounded-lg cursor-pointer transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-primary/50 ${
        isSelected
          ? "lg:bg-primary/[0.14] dark:lg:bg-primary/[0.18] lg:shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] active:bg-primary/15"
          : "hover:bg-surface-raised/60 active:bg-primary/15"
      }`}
    >
      {/* Favorite Star Toggle */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onToggleFavorite(clip);
        }}
        className={`size-[18px] lg:size-4 shrink-0 flex items-center justify-center cursor-pointer transition-colors ${
          clip.is_favorite
            ? "text-amber-400"
            : "text-muted-foreground/35 hover:text-muted-foreground"
        }`}
        aria-label={t.clips.actions.favorite}
      >
        <Star className={`size-3.5 ${clip.is_favorite ? "fill-current" : ""}`} />
      </button>

      {/* Mobile: vertical folder color bar; Desktop: folder color dot */}
      <span
        className="w-1 h-4 rounded-full shrink-0 lg:hidden"
        style={{ backgroundColor: folderColor }}
        title={folder?.name || t.clips.unfiled}
      />
      <span
        className="hidden lg:inline-block size-2 rounded-full shrink-0"
        style={{ backgroundColor: folderColor }}
        title={folder?.name || t.clips.unfiled}
      />

      {/* Compact Thumbnail for image/OG preview */}
      {hasPreviewImage ? (
        <div className="size-6 rounded-md overflow-hidden border border-border bg-surface-sunken shrink-0">
          <StorageImage
            storagePath={clip.storage_path}
            fallbackUrl={clip.og_image_url}
            alt={clip.title}
            className="size-6 object-cover"
          />
        </div>
      ) : clip.kind === "image" ? (
        <span className="size-6 rounded-md border border-border bg-surface-sunken shrink-0 flex items-center justify-center">
          <ImageIcon className="size-3 text-primary" />
        </span>
      ) : null}

      {/* Title & Mobile Subline */}
      <div className="min-w-0 flex-1">
        <p className="text-[13px] lg:text-xs font-medium text-foreground truncate leading-snug">
          {clip.title}
        </p>

        {(hostLabel || linkedTask) && (
          <div className="flex lg:hidden items-center gap-2 mt-0.5 text-[11px] font-mono text-muted-foreground">
            {hostLabel && <span className="text-primary truncate">{hostLabel}</span>}
            {linkedTask && (
              <span className="text-emerald-700 dark:text-emerald-400 shrink-0">
                {linkedTask.status === "done"
                  ? `${t.clips.actions.inTasks} (${t.clips.actions.inTasksDone})`
                  : t.clips.actions.inTasks}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Desktop Right Metadata */}
      {(linkedTask || hostLabel) && (
        <div className="hidden lg:flex items-center gap-1.5 shrink-0">
          {linkedTask && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onOpenLinkedTask(linkedTask);
              }}
              className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium whitespace-nowrap border transition-colors cursor-pointer ${
                linkedTask.status === "done"
                  ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-700 dark:text-emerald-400/80 hover:bg-emerald-500/20"
                  : "bg-emerald-500/15 border-emerald-500/30 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/25"
              }`}
              title={t.clips.actions.openLinkedTask}
            >
              <Check className="size-2.5 shrink-0" />
              <span>
                {linkedTask.status === "done"
                  ? t.clips.actions.inTasksDone
                  : t.clips.actions.inTasks}
              </span>
            </button>
          )}

          {safeUrl && hostLabel ? (
            <a
              href={safeUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-surface-sunken border border-border text-primary hover:border-primary/50 transition-colors shrink-0 max-w-[130px] truncate"
            >
              {hostLabel}
            </a>
          ) : hostLabel ? (
            <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-surface-sunken border border-border text-muted-foreground shrink-0">
              {hostLabel}
            </span>
          ) : null}
        </div>
      )}
    </div>
  );
};
