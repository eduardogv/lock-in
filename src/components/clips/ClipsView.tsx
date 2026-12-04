import React, { useState, useMemo, useEffect } from "react";
import {
  Plus,
  Search,
  Folder as FolderIcon,
  Kanban,
  LayoutGrid,
  List,
  Bookmark,
  Loader2,
  Settings2,
} from "lucide-react";
import type { Clip, ClipKanbanStatus, Task } from "../../types/database";
import { useFolders } from "../../hooks/useFolders";
import {
  useClips,
  useUpdateClip,
  useDeleteClip,
  useConvertClipToTask,
} from "../../hooks/useClips";
import { useTasks } from "../../hooks/useTasks";
import { buildLinkedTaskMap } from "../../lib/utils";
import { useTranslation } from "../../i18n/LanguageContext";
import { useConfirm } from "../../context/ConfirmContext";
import { ClipCard } from "./ClipCard";
import { ClipRow } from "./ClipRow";
import { ClipModal } from "./ClipModal";
import { FolderManagerModal } from "./FolderManagerModal";
import { ImageLightbox } from "../common/ImageLightbox";

interface ClipsViewProps {
  externalCreateTrigger?: number;
  onOpenTask: (task: Task) => void;
}

const COLUMNS: { id: ClipKanbanStatus; color: string }[] = [
  { id: "inbox", color: "#8b87ff" },
  { id: "reading", color: "#06b6d4" },
  { id: "active_projects", color: "#f59e0b" },
  { id: "archive", color: "#10b981" },
];

export const ClipsView: React.FC<ClipsViewProps> = ({
  externalCreateTrigger,
  onOpenTask,
}) => {
  const { t } = useTranslation();
  const confirm = useConfirm();
  const { data: folders = [] } = useFolders();
  const { data: clips = [], isLoading } = useClips();
  const { data: tasks = [] } = useTasks();
  const updateClip = useUpdateClip();
  const deleteClip = useDeleteClip();
  const convertToTask = useConvertClipToTask();

  const linkedTaskByClipId = useMemo(() => buildLinkedTaskMap(tasks), [tasks]);

  const [viewMode, setViewMode] = useState<"kanban" | "grid" | "list">(() => {
    try {
      const saved = localStorage.getItem("lockin_clips_view");
      if (saved === "kanban" || saved === "grid" || saved === "list") return saved;
    } catch {
      // Ignore storage errors
    }
    return "kanban";
  });

  const [mobileColumn, setMobileColumn] = useState<ClipKanbanStatus>("inbox");
  const [selectedFolderFilter, setSelectedFolderFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");

  const [isClipModalOpen, setIsClipModalOpen] = useState(false);
  const [editingClip, setEditingClip] = useState<Clip | null>(null);
  const [isFolderModalOpen, setIsFolderModalOpen] = useState(false);
  const [lightboxSrc, setLightboxSrc] = useState<string | null>(null);

  useEffect(() => {
    if (externalCreateTrigger && externalCreateTrigger > 0) {
      setEditingClip(null);
      setIsClipModalOpen(true);
    }
  }, [externalCreateTrigger]);

  const handleViewChange = (mode: "kanban" | "grid" | "list") => {
    setViewMode(mode);
    try {
      localStorage.setItem("lockin_clips_view", mode);
    } catch {
      // Ignore storage errors
    }
  };

  const folderMap = useMemo(() => {
    const map = new Map(folders.map((f) => [f.id, f]));
    return map;
  }, [folders]);

  const filteredClips = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return clips.filter((clip) => {
      if (selectedFolderFilter === "favorites") {
        if (!clip.is_favorite) return false;
      } else if (selectedFolderFilter === "unfiled") {
        if (clip.folder_id) return false;
      } else if (selectedFolderFilter !== "all") {
        if (clip.folder_id !== selectedFolderFilter) return false;
      }

      if (q) {
        const haystack = `${clip.title} ${clip.short_description || ""} ${clip.notes || ""} ${
          clip.host || ""
        } ${clip.url || ""}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });
  }, [clips, selectedFolderFilter, searchQuery]);

  const handleToggleFavorite = (clip: Clip) => {
    updateClip.mutate({ id: clip.id, is_favorite: !clip.is_favorite });
  };

  const handleMoveColumn = (clip: Clip, nextStatus: ClipKanbanStatus) => {
    if (clip.kanban_status === nextStatus) return;
    updateClip.mutate({ id: clip.id, kanban_status: nextStatus });
  };

  const handleMoveFolder = (clip: Clip, nextFolderId: string | null) => {
    updateClip.mutate({ id: clip.id, folder_id: nextFolderId });
  };

  const handleConvertToTask = async (clip: Clip) => {
    await convertToTask.mutateAsync(clip);
  };

  const handleDelete = async (clip: Clip) => {
    const ok = await confirm({
      title: t.clips.actions.deleteClip,
      description: clip.title,
      confirmLabel: t.common.delete,
      variant: "danger",
    });
    if (ok) {
      deleteClip.mutate(clip);
    }
  };

  const handleDragStart = (e: React.DragEvent, id: string) => {
    e.dataTransfer.setData("text/plain", id);
  };

  const handleDrop = (e: React.DragEvent, status: ClipKanbanStatus) => {
    e.preventDefault();
    const id = e.dataTransfer.getData("text/plain");
    const clip = clips.find((c) => c.id === id);
    if (clip && clip.kanban_status !== status) {
      handleMoveColumn(clip, status);
    }
  };

  const renderColumn = (col: { id: ClipKanbanStatus; color: string }, isMobile = false) => {
    const colClips = filteredClips.filter((c) => c.kanban_status === col.id);
    return (
      <div
        key={col.id}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => handleDrop(e, col.id)}
        className={`bg-surface/60 rounded-2xl border border-border flex flex-col ${
          isMobile ? "min-h-[320px]" : "min-h-[420px] max-h-[72vh]"
        }`}
      >
        <div className="p-3 border-b border-border flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="size-2 rounded-full" style={{ backgroundColor: col.color }} />
            <h3 className="text-xs font-semibold text-foreground">{t.clips.columns[col.id]}</h3>
          </div>
          <span className="text-[11px] font-mono bg-background px-1.5 py-0.5 rounded text-muted-foreground border border-border">
            {colClips.length}
          </span>
        </div>

        <div className="p-2.5 space-y-2.5 overflow-y-auto flex-1">
          {colClips.length === 0 ? (
            <div className="text-center py-8 text-xs text-muted-foreground/60 border border-dashed border-border rounded-xl">
              {t.clips.emptyColumn}
            </div>
          ) : (
            colClips.map((clip) => (
              <ClipCard
                key={clip.id}
                clip={clip}
                folder={clip.folder_id ? folderMap.get(clip.folder_id) : undefined}
                allFolders={folders}
                linkedTask={linkedTaskByClipId.get(clip.id)}
                onToggleFavorite={handleToggleFavorite}
                onMoveColumn={handleMoveColumn}
                onMoveFolder={handleMoveFolder}
                onConvertToTask={handleConvertToTask}
                onOpenLinkedTask={onOpenTask}
                onEdit={(c) => {
                  setEditingClip(c);
                  setIsClipModalOpen(true);
                }}
                onDelete={handleDelete}
                onOpenImage={(src) => setLightboxSrc(src)}
                onDragStart={isMobile ? undefined : handleDragStart}
              />
            ))
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-surface-raised border border-border flex items-center justify-center shadow-sm">
            <Bookmark className="size-5 text-primary" />
          </div>
          <div>
            <h2 className="text-xl font-bold tracking-tight text-foreground">{t.clips.title}</h2>
            <p className="text-xs text-muted-foreground">{t.clips.subtitle}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center p-1 rounded-xl bg-surface border border-border text-xs">
            <button
              type="button"
              onClick={() => handleViewChange("kanban")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                viewMode === "kanban"
                  ? "bg-surface-raised text-foreground font-semibold shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Kanban className="size-3.5" />
              <span>{t.clips.viewKanban}</span>
            </button>
            <button
              type="button"
              onClick={() => handleViewChange("grid")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                viewMode === "grid"
                  ? "bg-surface-raised text-foreground font-semibold shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <LayoutGrid className="size-3.5" />
              <span>{t.clips.viewGrid}</span>
            </button>
            <button
              type="button"
              onClick={() => handleViewChange("list")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                viewMode === "list"
                  ? "bg-surface-raised text-foreground font-semibold shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <List className="size-3.5" />
              <span>{t.clips.viewList}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setIsFolderModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-surface hover:bg-surface-raised border border-border text-xs font-medium text-foreground transition-colors cursor-pointer"
          >
            <Settings2 className="size-3.5 text-primary" />
            <span>{t.clips.manageFolders}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setEditingClip(null);
              setIsClipModalOpen(true);
            }}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary hover:bg-primary-hover text-background text-xs font-semibold shadow-sm transition-colors cursor-pointer"
          >
            <Plus className="size-4" />
            <span>{t.clips.newClip}</span>
          </button>
        </div>
      </div>

      {/* Search Bar */}
      <div className="relative">
        <Search className="size-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={t.clips.searchPlaceholder}
          className="w-full pl-10 pr-4 py-2.5 rounded-xl liquid-lens text-xs text-foreground placeholder:text-subtle-foreground outline-none focus:border-primary/60"
        />
      </div>

      {/* Exclusive Folder Filter Pills (Zero Clip Tags) */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
        <button
          type="button"
          onClick={() => setSelectedFolderFilter("all")}
          className={`px-3 py-1.5 rounded-full border shrink-0 transition-all cursor-pointer ${
            selectedFolderFilter === "all"
              ? "bg-primary/20 border-primary text-foreground font-medium"
              : "border-border text-muted-foreground hover:text-foreground bg-surface"
          }`}
        >
          {t.clips.allClips} ({clips.length})
        </button>

        <button
          type="button"
          onClick={() => setSelectedFolderFilter("favorites")}
          className={`px-3 py-1.5 rounded-full border shrink-0 transition-all cursor-pointer ${
            selectedFolderFilter === "favorites"
              ? "bg-amber-500/20 border-amber-500 text-amber-300 font-medium"
              : "border-border text-muted-foreground hover:text-foreground bg-surface"
          }`}
        >
          {t.clips.favorites} ({clips.filter((c) => c.is_favorite).length})
        </button>

        {folders.map((folder) => {
          const count = clips.filter((c) => c.folder_id === folder.id).length;
          const isSelected = selectedFolderFilter === folder.id;
          return (
            <button
              key={folder.id}
              type="button"
              onClick={() => setSelectedFolderFilter(folder.id)}
              className={`px-3 py-1.5 rounded-full border shrink-0 flex items-center gap-1.5 transition-all cursor-pointer ${
                isSelected
                  ? "text-foreground font-medium"
                  : "border-border text-muted-foreground hover:text-foreground bg-surface"
              }`}
              style={{
                backgroundColor: isSelected ? `${folder.color}25` : undefined,
                borderColor: isSelected ? folder.color : undefined,
              }}
            >
              <FolderIcon className="size-3 shrink-0" style={{ color: folder.color }} />
              <span>{folder.name}</span>
              <span className="text-[10px] opacity-70">({count})</span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setSelectedFolderFilter("unfiled")}
          className={`px-3 py-1.5 rounded-full border shrink-0 transition-all cursor-pointer ${
            selectedFolderFilter === "unfiled"
              ? "bg-surface-raised border-border-strong text-foreground font-medium"
              : "border-border text-muted-foreground hover:text-foreground bg-surface"
          }`}
        >
          {t.clips.unfiled} ({clips.filter((c) => !c.folder_id).length})
        </button>
      </div>

      {/* Main Content */}
      {isLoading ? (
        <div className="py-20 flex items-center justify-center gap-2 text-xs text-muted-foreground font-mono">
          <Loader2 className="size-4 animate-spin text-primary" />
          <span>{t.common.loading}</span>
        </div>
      ) : viewMode === "kanban" ? (
        <div className="space-y-3">
          {/* Mobile Column Tabs */}
          <div className="md:hidden flex items-center gap-1.5 overflow-x-auto pb-1">
            {COLUMNS.map((col) => {
              const count = filteredClips.filter((c) => c.kanban_status === col.id).length;
              const isActive = mobileColumn === col.id;
              return (
                <button
                  key={col.id}
                  type="button"
                  onClick={() => setMobileColumn(col.id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-medium shrink-0 cursor-pointer ${
                    isActive
                      ? "bg-primary/20 border-primary/50 text-foreground"
                      : "bg-surface border-border text-muted-foreground"
                  }`}
                >
                  <span className="size-2 rounded-full" style={{ backgroundColor: col.color }} />
                  <span>{t.clips.columns[col.id]}</span>
                  <span className="font-mono text-[10px] opacity-75">({count})</span>
                </button>
              );
            })}
          </div>

          <div className="md:hidden">
            {renderColumn(COLUMNS.find((c) => c.id === mobileColumn) || COLUMNS[0], true)}
          </div>

          <div className="hidden md:grid md:grid-cols-4 gap-4 items-start">
            {COLUMNS.map((col) => renderColumn(col, false))}
          </div>
        </div>
      ) : filteredClips.length === 0 ? (
        <div className="py-16 text-center text-xs text-muted-foreground liquid-lens rounded-2xl">
          {t.clips.emptyState}
        </div>
      ) : viewMode === "list" ? (
        <div className="liquid-lens rounded-2xl p-2 divide-y divide-border/50">
          {filteredClips.map((clip) => (
            <ClipRow
              key={clip.id}
              clip={clip}
              folder={clip.folder_id ? folderMap.get(clip.folder_id) : undefined}
              allFolders={folders}
              linkedTask={linkedTaskByClipId.get(clip.id)}
              onToggleFavorite={handleToggleFavorite}
              onMoveColumn={handleMoveColumn}
              onMoveFolder={handleMoveFolder}
              onConvertToTask={handleConvertToTask}
              onOpenLinkedTask={onOpenTask}
              onEdit={(c) => {
                setEditingClip(c);
                setIsClipModalOpen(true);
              }}
              onDelete={handleDelete}
              onOpenImage={(src) => setLightboxSrc(src)}
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredClips.map((clip) => (
            <ClipCard
              key={clip.id}
              clip={clip}
              folder={clip.folder_id ? folderMap.get(clip.folder_id) : undefined}
              allFolders={folders}
              linkedTask={linkedTaskByClipId.get(clip.id)}
              onToggleFavorite={handleToggleFavorite}
              onMoveColumn={handleMoveColumn}
              onMoveFolder={handleMoveFolder}
              onConvertToTask={handleConvertToTask}
              onOpenLinkedTask={onOpenTask}
              onEdit={(c) => {
                setEditingClip(c);
                setIsClipModalOpen(true);
              }}
              onDelete={handleDelete}
              onOpenImage={(src) => setLightboxSrc(src)}
            />
          ))}
        </div>
      )}

      <ClipModal
        isOpen={isClipModalOpen}
        editingClip={editingClip}
        folders={folders}
        defaultFolderId={
          selectedFolderFilter !== "all" &&
          selectedFolderFilter !== "favorites" &&
          selectedFolderFilter !== "unfiled"
            ? selectedFolderFilter
            : null
        }
        onClose={() => {
          setIsClipModalOpen(false);
          setEditingClip(null);
        }}
      />

      <FolderManagerModal
        isOpen={isFolderModalOpen}
        folders={folders}
        onClose={() => setIsFolderModalOpen(false)}
      />

      <ImageLightbox src={lightboxSrc} onClose={() => setLightboxSrc(null)} />
    </div>
  );
};
