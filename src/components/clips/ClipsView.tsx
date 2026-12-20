import React, { useState, useMemo, useEffect } from "react";
import {
  Plus,
  Search,
  Kanban,
  LayoutGrid,
  List,
  Loader2,
  Settings2,
  Star,
  ChevronDown,
  ChevronRight,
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
import { useListKeyboardNavigation } from "../../hooks/useListKeyboardNavigation";
import { buildLinkedTaskMap } from "../../lib/utils";
import { useTranslation } from "../../i18n/LanguageContext";
import { useConfirm } from "../../context/ConfirmContext";
import { ClipCard } from "./ClipCard";
import { ClipRow } from "./ClipRow";
import { ClipDetailSheet } from "./ClipDetailSheet";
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
    return "list";
  });

  const [mobileColumn, setMobileColumn] = useState<ClipKanbanStatus>("inbox");
  const [selectedFolderFilter, setSelectedFolderFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedClipId, setSelectedClipId] = useState<string | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [collapsed, setCollapsed] = useState<Record<ClipKanbanStatus, boolean>>({
    inbox: false,
    reading: false,
    active_projects: false,
    archive: false,
  });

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
    setIsDrawerOpen(false);
    try {
      localStorage.setItem("lockin_clips_view", mode);
    } catch {
      // Ignore storage errors
    }
  };

  const folderMap = useMemo(() => {
    return new Map(folders.map((f) => [f.id, f]));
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

  const selectedClip = useMemo(
    () => (selectedClipId ? clips.find((c) => c.id === selectedClipId) || null : null),
    [clips, selectedClipId]
  );

  const nonEmptyColumns = useMemo(
    () => COLUMNS.filter((col) => filteredClips.some((c) => c.kanban_status === col.id)),
    [filteredClips]
  );
  const singleGroup = nonEmptyColumns.length === 1;

  const firstVisualClip = useMemo(() => {
    for (const col of COLUMNS) {
      const match = filteredClips.find((c) => c.kanban_status === col.id);
      if (match) return match;
    }
    return filteredClips[0] || null;
  }, [filteredClips]);

  // On desktop List view (Master-Detail), always keep a visible clip in the right inspector
  const activeDesktopClip = useMemo(() => {
    if (selectedClip && filteredClips.some((c) => c.id === selectedClip.id)) {
      return selectedClip;
    }
    return firstVisualClip;
  }, [selectedClip, filteredClips, firstVisualClip]);

  const orderedVisibleClipIds = useMemo(() => {
    const ids: string[] = [];
    for (const col of nonEmptyColumns) {
      if (collapsed[col.id]) continue;
      for (const clip of filteredClips) {
        if (clip.kanban_status === col.id) {
          ids.push(clip.id);
        }
      }
    }
    return ids;
  }, [nonEmptyColumns, collapsed, filteredClips]);

  useListKeyboardNavigation({
    orderedIds: orderedVisibleClipIds,
    selectedId: activeDesktopClip?.id ?? null,
    onSelect: setSelectedClipId,
    enabled:
      viewMode === "list" &&
      !isClipModalOpen &&
      !isFolderModalOpen &&
      !isDrawerOpen &&
      !lightboxSrc,
    rowAttr: "data-clip-row-id",
  });

  const favoritesCount = useMemo(
    () => clips.filter((c) => c.is_favorite).length,
    [clips]
  );
  const unfiledCount = useMemo(
    () => clips.filter((c) => !c.folder_id).length,
    [clips]
  );

  const handleOpenClip = (clip: Clip) => {
    setSelectedClipId(clip.id);
    if (viewMode !== "list" || (typeof window !== "undefined" && window.innerWidth < 1024)) {
      setIsDrawerOpen(true);
    }
  };

  const handleUpdateClip = (id: string, updates: Partial<Clip>) => {
    updateClip.mutate({ id, ...updates });
  };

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
      if (selectedClipId === clip.id) {
        setSelectedClipId(null);
        setIsDrawerOpen(false);
      }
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

  const searchInputBar = (
    <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl liquid-lens focus-within:border-primary/50 transition-colors">
      <Search className="size-3.5 text-primary shrink-0" />
      <input
        type="text"
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        placeholder={t.clips.searchPlaceholder}
        className="flex-1 bg-transparent text-xs text-foreground placeholder:text-subtle-foreground outline-none"
      />
    </div>
  );

  const renderColumn = (col: { id: ClipKanbanStatus; color: string }, isMobile = false) => {
    const colClips = filteredClips.filter((c) => c.kanban_status === col.id);
    return (
      <div
        key={col.id}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => handleDrop(e, col.id)}
        className={`liquid-lens rounded-2xl overflow-hidden flex flex-col ${
          isMobile ? "min-h-[320px]" : "min-h-[420px] max-h-[72vh]"
        }`}
      >
        <div className="px-3.5 py-2.5 bg-surface-sunken/60 border-b border-border/80 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="size-2 rounded-full" style={{ backgroundColor: col.color }} />
            <h3 className="text-xs font-semibold text-foreground">{t.clips.columns[col.id]}</h3>
          </div>
          <span className="text-[11px] font-mono bg-surface px-1.5 py-0.5 rounded text-muted-foreground border border-border">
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
                onInspect={handleOpenClip}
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
    <div className="space-y-3">
      {/* Compact Top Bar: Folder Filter Pills + View Toggle + Folders + New Clip */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 overflow-x-auto min-w-0 flex-1 py-0.5 text-xs">
          <button
            type="button"
            onClick={() => setSelectedFolderFilter("all")}
            className={`px-2.5 py-1 rounded-full border shrink-0 transition-colors cursor-pointer ${
              selectedFolderFilter === "all"
                ? "bg-primary/20 border-primary/50 text-foreground font-medium"
                : "bg-surface/80 border-border text-muted-foreground hover:text-foreground"
            }`}
          >
            {t.clips.allClips} ({clips.length})
          </button>

          {favoritesCount > 0 && (
            <button
              type="button"
              onClick={() => setSelectedFolderFilter("favorites")}
              className={`px-2.5 py-1 rounded-full border shrink-0 inline-flex items-center gap-1 transition-colors cursor-pointer ${
                selectedFolderFilter === "favorites"
                  ? "bg-amber-500/20 border-amber-500/50 text-amber-700 dark:text-amber-300 font-medium"
                  : "bg-surface/80 border-border text-muted-foreground hover:text-foreground"
              }`}
            >
              <Star className="size-3 text-amber-400 fill-current" />
              <span>{t.clips.favorites}</span>
              <span className="text-[10px] opacity-70">({favoritesCount})</span>
            </button>
          )}

          {folders.map((folder) => {
            const count = clips.filter((c) => c.folder_id === folder.id).length;
            const isSelected = selectedFolderFilter === folder.id;
            return (
              <button
                key={folder.id}
                type="button"
                onClick={() => setSelectedFolderFilter(folder.id)}
                className={`px-2.5 py-1 rounded-full border shrink-0 flex items-center gap-1.5 transition-colors cursor-pointer ${
                  isSelected
                    ? "text-foreground font-medium"
                    : "bg-surface/80 border-border text-muted-foreground hover:text-foreground"
                }`}
                style={{
                  backgroundColor: isSelected ? `${folder.color}22` : undefined,
                  borderColor: isSelected ? `${folder.color}80` : undefined,
                }}
              >
                <span
                  className="size-2 rounded-full shrink-0"
                  style={{ backgroundColor: folder.color }}
                />
                <span>{folder.name}</span>
                <span className="text-[10px] opacity-70">({count})</span>
              </button>
            );
          })}

          {unfiledCount > 0 && (
            <button
              type="button"
              onClick={() => setSelectedFolderFilter("unfiled")}
              className={`px-2.5 py-1 rounded-full border shrink-0 transition-colors cursor-pointer ${
                selectedFolderFilter === "unfiled"
                  ? "bg-surface-raised border-border-strong text-foreground font-medium"
                  : "bg-surface/80 border-border text-muted-foreground hover:text-foreground"
              }`}
            >
              {t.clips.unfiled} ({unfiledCount})
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <div className="flex items-center p-0.5 rounded-lg bg-surface border border-border text-[11px]">
            <button
              type="button"
              onClick={() => handleViewChange("list")}
              className={`flex items-center gap-1 px-2 py-1 rounded-md transition-colors cursor-pointer ${
                viewMode === "list"
                  ? "bg-surface-raised text-foreground font-medium"
                  : "text-muted-foreground hover:text-foreground"
              }`}
              aria-label={t.clips.viewList}
            >
              <List className="size-3.5" />
              <span className="hidden sm:inline">{t.clips.viewList}</span>
            </button>
            <button
              type="button"
              onClick={() => handleViewChange("grid")}
              className={`flex items-center gap-1 px-2 py-1 rounded-md transition-colors cursor-pointer ${
                viewMode === "grid"
                  ? "bg-surface-raised text-foreground font-medium"
                  : "text-muted-foreground hover:text-foreground"
              }`}
              aria-label={t.clips.viewGrid}
            >
              <LayoutGrid className="size-3.5" />
              <span className="hidden sm:inline">{t.clips.viewGrid}</span>
            </button>
            <button
              type="button"
              onClick={() => handleViewChange("kanban")}
              className={`flex items-center gap-1 px-2 py-1 rounded-md transition-colors cursor-pointer ${
                viewMode === "kanban"
                  ? "bg-surface-raised text-foreground font-medium"
                  : "text-muted-foreground hover:text-foreground"
              }`}
              aria-label={t.clips.viewKanban}
            >
              <Kanban className="size-3.5" />
              <span className="hidden sm:inline">{t.clips.viewKanban}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setIsFolderModalOpen(true)}
            className="h-7 px-2 rounded-lg bg-surface hover:bg-surface-raised border border-border text-muted-foreground hover:text-foreground text-xs inline-flex items-center gap-1 transition-colors cursor-pointer"
            title={t.clips.manageFolders}
            aria-label={t.clips.manageFolders}
          >
            <Settings2 className="size-3.5 text-primary" />
            <span className="hidden md:inline">{t.clips.manageFolders}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setEditingClip(null);
              setIsClipModalOpen(true);
            }}
            className="h-7 px-2 sm:px-2.5 rounded-lg bg-primary/15 hover:bg-primary/25 border border-primary/35 text-primary text-xs font-medium inline-flex items-center gap-1 transition-colors cursor-pointer"
            aria-label={t.clips.newClip}
          >
            <Plus className="size-3.5" />
            <span className="hidden sm:inline">{t.clips.newClip}</span>
          </button>
        </div>
      </div>

      {/* Main Content */}
      {isLoading ? (
        <div className="py-20 flex items-center justify-center gap-2 text-xs text-muted-foreground font-mono">
          <Loader2 className="size-4 animate-spin text-primary" />
          <span>{t.common.loading}</span>
        </div>
      ) : viewMode === "list" ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Left: Search + Compact Grouped Clips List */}
          <div className="lg:col-span-7 min-w-0 space-y-3">
            {searchInputBar}

            {filteredClips.length === 0 ? (
              <div className="py-12 text-center text-xs text-muted-foreground liquid-lens rounded-2xl">
                {t.clips.emptyState}
              </div>
            ) : (
              nonEmptyColumns.map((col) => {
                const groupClips = filteredClips.filter((c) => c.kanban_status === col.id);
                const isCollapsed = collapsed[col.id];

                return (
                  <div key={col.id} className="liquid-lens rounded-2xl overflow-hidden">
                    <button
                      type="button"
                      onClick={() =>
                        setCollapsed((prev) => ({ ...prev, [col.id]: !prev[col.id] }))
                      }
                      className={`${
                        singleGroup ? "hidden lg:flex" : "flex"
                      } w-full items-center justify-between px-3.5 py-2 bg-surface-sunken/60 hover:bg-surface-sunken/80 border-b border-border/80 transition-colors cursor-pointer text-xs font-semibold`}
                    >
                      <div className="flex items-center gap-2">
                        {isCollapsed ? (
                          <ChevronRight className="size-3.5 text-muted-foreground" />
                        ) : (
                          <ChevronDown className="size-3.5 text-muted-foreground" />
                        )}
                        <span
                          className="size-2 rounded-full"
                          style={{ backgroundColor: col.color }}
                        />
                        <span className="text-foreground">{t.clips.columns[col.id]}</span>
                      </div>
                      <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-surface border border-border text-muted-foreground">
                        {groupClips.length}
                      </span>
                    </button>

                    {(!isCollapsed || singleGroup) && (
                      <div
                        className={`p-1.5 divide-y divide-border/50 ${
                          isCollapsed && singleGroup ? "lg:hidden" : ""
                        }`}
                      >
                        {groupClips.map((clip) => (
                          <ClipRow
                            key={clip.id}
                            clip={clip}
                            folder={clip.folder_id ? folderMap.get(clip.folder_id) : undefined}
                            linkedTask={linkedTaskByClipId.get(clip.id)}
                            isSelected={activeDesktopClip?.id === clip.id}
                            onToggleFavorite={handleToggleFavorite}
                            onOpen={handleOpenClip}
                            onOpenLinkedTask={onOpenTask}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* Right: Always-open Master-Detail Inspector on Desktop (lg+) */}
          <div className="hidden lg:block lg:col-span-5 lg:sticky lg:top-[68px]">
            {activeDesktopClip ? (
              <ClipDetailSheet
                clip={activeDesktopClip}
                folders={folders}
                linkedTask={linkedTaskByClipId.get(activeDesktopClip.id)}
                isOpen={true}
                variant="inline"
                onClose={() => setSelectedClipId(null)}
                onUpdateClip={handleUpdateClip}
                onToggleFavorite={handleToggleFavorite}
                onConvertToTask={handleConvertToTask}
                onOpenLinkedTask={onOpenTask}
                onDelete={handleDelete}
                onOpenImage={(src) => setLightboxSrc(src)}
              />
            ) : (
              <div className="liquid-lens rounded-2xl p-10 text-center text-xs text-muted-foreground">
                {t.clips.emptyState}
              </div>
            )}
          </div>
        </div>
      ) : viewMode === "kanban" ? (
        <div className="space-y-3">
          {searchInputBar}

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
      ) : (
        <div className="space-y-3">
          {searchInputBar}

          {filteredClips.length === 0 ? (
            <div className="py-16 text-center text-xs text-muted-foreground liquid-lens rounded-2xl">
              {t.clips.emptyState}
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
                  onInspect={handleOpenClip}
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
        </div>
      )}

      {/* Mobile Bottom-Sheet / Slide-Over Drawer Inspector */}
      <ClipDetailSheet
        clip={selectedClip}
        folders={folders}
        linkedTask={selectedClip ? linkedTaskByClipId.get(selectedClip.id) : undefined}
        isOpen={isDrawerOpen && Boolean(selectedClip)}
        variant="drawer"
        onClose={() => setIsDrawerOpen(false)}
        onUpdateClip={handleUpdateClip}
        onToggleFavorite={handleToggleFavorite}
        onConvertToTask={handleConvertToTask}
        onOpenLinkedTask={onOpenTask}
        onDelete={handleDelete}
        onOpenImage={(src) => setLightboxSrc(src)}
      />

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
