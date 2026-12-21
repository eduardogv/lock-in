import React, { useState, useMemo, useEffect } from "react";
import {
  Plus,
  Search,
  LayoutGrid,
  List,
  Loader2,
  Settings2,
  Star,
  ChevronDown,
  ChevronRight,
  Inbox,
  Folder as FolderIcon,
  Archive,
  Check,
  X,
} from "lucide-react";
import type { Clip, Task } from "../../types/database";
import { useFolders } from "../../hooks/useFolders";
import {
  useClips,
  useUpdateClip,
  useDeleteClip,
  useConvertClipToTask,
} from "../../hooks/useClips";
import { useTasks } from "../../hooks/useTasks";
import { useListKeyboardNavigation } from "../../hooks/useListKeyboardNavigation";
import {
  buildLinkedTaskMap,
  getClipVaultState,
  toClipKanbanStatus,
  type ClipVaultState,
} from "../../lib/utils";
import { useTranslation } from "../../i18n/LanguageContext";
import { useConfirm } from "../../context/ConfirmContext";
import { ClipCard } from "./ClipCard";
import { ClipRow } from "./ClipRow";
import { ClipInboxCard } from "./ClipInboxCard";
import { ClipDetailSheet } from "./ClipDetailSheet";
import { ClipModal } from "./ClipModal";
import { FolderManagerModal } from "./FolderManagerModal";
import { ImageLightbox } from "../common/ImageLightbox";

interface ClipsViewProps {
  externalCreateTrigger?: number;
  externalNavTarget?: { clip?: Clip; mode?: "inbox" | "vault" } | null;
  onClearExternalNavTarget?: () => void;
  onOpenTask: (task: Task) => void;
}

type ClipsMode = "inbox" | "vault";
type VaultViewMode = "list" | "grid";

interface FolderGroup {
  key: string;
  label: string;
  color: string;
  clips: Clip[];
}

export const ClipsView: React.FC<ClipsViewProps> = ({
  externalCreateTrigger,
  externalNavTarget,
  onClearExternalNavTarget,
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

  const [activeMode, setActiveMode] = useState<ClipsMode>(() => {
    try {
      const saved = localStorage.getItem("lockin_clips_mode");
      if (saved === "inbox" || saved === "vault") return saved;
    } catch {
      // Ignore storage errors
    }
    return "inbox";
  });

  const [vaultViewMode, setVaultViewMode] = useState<VaultViewMode>(() => {
    try {
      const saved = localStorage.getItem("lockin_clips_view");
      if (saved === "grid" || saved === "list") return saved;
    } catch {
      // Ignore storage errors
    }
    return "list";
  });

  const [selectedFolderFilter, setSelectedFolderFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedClipId, setSelectedClipId] = useState<string | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [collapsedFolders, setCollapsedFolders] = useState<Record<string, boolean>>({});

  const [isClipModalOpen, setIsClipModalOpen] = useState(false);
  const [editingClip, setEditingClip] = useState<Clip | null>(null);
  const [isFolderModalOpen, setIsFolderModalOpen] = useState(false);
  const [lightboxSrc, setLightboxSrc] = useState<string | null>(null);
  const [createdTaskToast, setCreatedTaskToast] = useState<Task | null>(null);

  useEffect(() => {
    if (externalCreateTrigger && externalCreateTrigger > 0) {
      setEditingClip(null);
      setIsClipModalOpen(true);
    }
  }, [externalCreateTrigger]);

  useEffect(() => {
    if (!createdTaskToast) return;
    const timer = window.setTimeout(() => setCreatedTaskToast(null), 4500);
    return () => window.clearTimeout(timer);
  }, [createdTaskToast]);

  const handleModeChange = (mode: ClipsMode) => {
    setActiveMode(mode);
    setIsDrawerOpen(false);
    try {
      localStorage.setItem("lockin_clips_mode", mode);
    } catch {
      // Ignore storage errors
    }
  };

  useEffect(() => {
    if (!externalNavTarget) return;
    setSearchQuery("");

    if (externalNavTarget.clip) {
      const targetClip = externalNavTarget.clip;
      const state = getClipVaultState(targetClip.kanban_status);
      const nextMode: ClipsMode = state === "inbox" ? "inbox" : "vault";
      setActiveMode(nextMode);
      try {
        localStorage.setItem("lockin_clips_mode", nextMode);
      } catch {
        // Ignore storage errors
      }
      if (nextMode === "vault") {
        setSelectedFolderFilter(state === "archived" ? "archived" : "all");
      }
      setSelectedClipId(targetClip.id);
      const shouldOpenDrawer =
        typeof window !== "undefined" &&
        (window.innerWidth < 1024 || (nextMode === "vault" && vaultViewMode === "grid"));
      setIsDrawerOpen(shouldOpenDrawer);
    } else if (externalNavTarget.mode) {
      setActiveMode(externalNavTarget.mode);
      setIsDrawerOpen(false);
      try {
        localStorage.setItem("lockin_clips_mode", externalNavTarget.mode);
      } catch {
        // Ignore storage errors
      }
    }

    onClearExternalNavTarget?.();
  }, [externalNavTarget, vaultViewMode, onClearExternalNavTarget]);

  const handleVaultViewChange = (mode: VaultViewMode) => {
    setVaultViewMode(mode);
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

  const matchesSearch = (clip: Clip, normalizedQuery: string) => {
    if (!normalizedQuery) return true;
    const haystack = `${clip.title} ${clip.short_description || ""} ${clip.notes || ""} ${
      clip.host || ""
    } ${clip.url || ""}`.toLowerCase();
    return haystack.includes(normalizedQuery);
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const inboxTotalCount = useMemo(
    () => clips.filter((c) => getClipVaultState(c.kanban_status) === "inbox").length,
    [clips]
  );

  const inboxClips = useMemo(
    () =>
      clips.filter(
        (c) =>
          getClipVaultState(c.kanban_status) === "inbox" &&
          matchesSearch(c, normalizedQuery)
      ),
    [clips, normalizedQuery]
  );

  const activeVaultClips = useMemo(
    () => clips.filter((c) => getClipVaultState(c.kanban_status) !== "archived"),
    [clips]
  );

  const archivedClips = useMemo(
    () => clips.filter((c) => getClipVaultState(c.kanban_status) === "archived"),
    [clips]
  );

  const favoritesCount = useMemo(
    () => activeVaultClips.filter((c) => c.is_favorite).length,
    [activeVaultClips]
  );

  const unfiledCount = useMemo(
    () => activeVaultClips.filter((c) => !c.folder_id).length,
    [activeVaultClips]
  );

  const vaultFilteredClips = useMemo(() => {
    const base =
      selectedFolderFilter === "archived"
        ? archivedClips
        : activeVaultClips.filter((clip) => {
            if (selectedFolderFilter === "favorites") return clip.is_favorite;
            if (selectedFolderFilter === "unfiled") return !clip.folder_id;
            if (selectedFolderFilter !== "all") return clip.folder_id === selectedFolderFilter;
            return true;
          });

    return base.filter((clip) => matchesSearch(clip, normalizedQuery));
  }, [activeVaultClips, archivedClips, selectedFolderFilter, normalizedQuery]);

  // In Vault -> List with "All" selected, group cleanly by Folder (+ Unfiled)
  const vaultFolderGroups = useMemo<FolderGroup[]>(() => {
    if (selectedFolderFilter !== "all") return [];

    const groups: FolderGroup[] = [];
    const byFolder = new Map<string, Clip[]>();
    const unfiled: Clip[] = [];

    for (const clip of vaultFilteredClips) {
      if (clip.folder_id && folderMap.has(clip.folder_id)) {
        const list = byFolder.get(clip.folder_id) || [];
        list.push(clip);
        byFolder.set(clip.folder_id, list);
      } else {
        unfiled.push(clip);
      }
    }

    for (const folder of folders) {
      const folderClips = byFolder.get(folder.id);
      if (folderClips && folderClips.length > 0) {
        groups.push({
          key: folder.id,
          label: folder.name,
          color: folder.color,
          clips: folderClips,
        });
      }
    }

    if (unfiled.length > 0) {
      groups.push({
        key: "unfiled",
        label: t.clips.unfiled,
        color: "#71717a",
        clips: unfiled,
      });
    }

    return groups;
  }, [selectedFolderFilter, vaultFilteredClips, folders, folderMap, t.clips.unfiled]);

  const singleFolderGroup = vaultFolderGroups.length === 1;

  const currentModeVisibleClips = useMemo(() => {
    if (activeMode === "inbox") return inboxClips;
    if (vaultViewMode === "list" && selectedFolderFilter === "all") {
      return vaultFolderGroups.flatMap((g) => g.clips);
    }
    return vaultFilteredClips;
  }, [activeMode, inboxClips, vaultViewMode, selectedFolderFilter, vaultFolderGroups, vaultFilteredClips]);

  const selectedClip = useMemo(
    () => (selectedClipId ? clips.find((c) => c.id === selectedClipId) || null : null),
    [clips, selectedClipId]
  );

  // On desktop Master-Detail (Inbox or Vault List), keep a visible clip active in the right inspector
  const activeDesktopClip = useMemo(() => {
    if (selectedClip && currentModeVisibleClips.some((c) => c.id === selectedClip.id)) {
      return selectedClip;
    }
    return currentModeVisibleClips[0] || null;
  }, [selectedClip, currentModeVisibleClips]);

  const orderedVisibleClipIds = useMemo(() => {
    if (activeMode === "inbox") {
      return inboxClips.map((c) => c.id);
    }
    if (vaultViewMode !== "list") return [];
    if (selectedFolderFilter !== "all") {
      return vaultFilteredClips.map((c) => c.id);
    }
    const ids: string[] = [];
    for (const group of vaultFolderGroups) {
      if (collapsedFolders[group.key] && !singleFolderGroup) continue;
      for (const clip of group.clips) {
        ids.push(clip.id);
      }
    }
    return ids;
  }, [
    activeMode,
    inboxClips,
    vaultViewMode,
    selectedFolderFilter,
    vaultFilteredClips,
    vaultFolderGroups,
    collapsedFolders,
    singleFolderGroup,
  ]);

  useListKeyboardNavigation({
    orderedIds: orderedVisibleClipIds,
    selectedId: activeDesktopClip?.id ?? null,
    onSelect: setSelectedClipId,
    enabled:
      (activeMode === "inbox" || (activeMode === "vault" && vaultViewMode === "list")) &&
      !isClipModalOpen &&
      !isFolderModalOpen &&
      !isDrawerOpen &&
      !lightboxSrc,
    rowAttr: "data-clip-row-id",
  });

  const handleOpenClip = (clip: Clip) => {
    setSelectedClipId(clip.id);
    const isDesktopMasterDetail =
      typeof window !== "undefined" &&
      window.innerWidth >= 1024 &&
      (activeMode === "inbox" || vaultViewMode === "list");

    if (!isDesktopMasterDetail) {
      setIsDrawerOpen(true);
    }
  };

  const handleUpdateClip = (id: string, updates: Partial<Clip>) => {
    updateClip.mutate({ id, ...updates });
  };

  const handleToggleFavorite = (clip: Clip) => {
    updateClip.mutate({ id: clip.id, is_favorite: !clip.is_favorite });
  };

  const handleSetVaultState = (clip: Clip, nextState: ClipVaultState) => {
    const nextStatus = toClipKanbanStatus(nextState);
    if (clip.kanban_status === nextStatus) return;
    updateClip.mutate({ id: clip.id, kanban_status: nextStatus });
  };

  const handleMoveFolder = (clip: Clip, nextFolderId: string | null) => {
    updateClip.mutate({ id: clip.id, folder_id: nextFolderId });
  };

  const handleTriageFileToFolder = (clip: Clip, folderId: string) => {
    updateClip.mutate({
      id: clip.id,
      folder_id: folderId,
      kanban_status: toClipKanbanStatus("vault"),
    });
  };

  const handleTriageKeepInVault = (clip: Clip) => {
    updateClip.mutate({
      id: clip.id,
      kanban_status: toClipKanbanStatus("vault"),
    });
  };

  const handleConvertToTask = async (clip: Clip) => {
    const created = await convertToTask.mutateAsync(clip);
    setCreatedTaskToast(created);
    if (getClipVaultState(clip.kanban_status) === "inbox") {
      updateClip.mutate({
        id: clip.id,
        kanban_status: toClipKanbanStatus("vault"),
      });
    }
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

  const isSpecificFolderSelected =
    selectedFolderFilter !== "all" &&
    selectedFolderFilter !== "favorites" &&
    selectedFolderFilter !== "unfiled" &&
    selectedFolderFilter !== "archived";

  const desktopInspectorColumn = (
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
  );

  return (
    <div className="space-y-3">
      {/* Row 1: Primary Mode Switcher (Inbox | Vault) + View & Utility Actions */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="inline-flex items-center p-0.5 rounded-xl bg-surface-sunken border border-border text-xs">
          <button
            type="button"
            onClick={() => handleModeChange("inbox")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
              activeMode === "inbox"
                ? "bg-surface-raised text-foreground font-semibold shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Inbox className="size-3.5 text-primary" />
            <span>{t.clips.modes.inbox}</span>
            <span
              className={`px-1.5 py-0.5 rounded-md text-[10px] font-mono leading-none ${
                activeMode === "inbox"
                  ? "bg-primary/15 text-primary"
                  : "bg-surface text-muted-foreground"
              }`}
            >
              {inboxTotalCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleModeChange("vault")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
              activeMode === "vault"
                ? "bg-surface-raised text-foreground font-semibold shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <FolderIcon className="size-3.5 text-primary" />
            <span>{t.clips.modes.vault}</span>
            <span className="px-1.5 py-0.5 rounded-md text-[10px] font-mono leading-none bg-surface text-muted-foreground">
              {activeVaultClips.length}
            </span>
          </button>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {activeMode === "vault" && (
            <div className="flex items-center p-0.5 rounded-lg bg-surface border border-border text-[11px]">
              <button
                type="button"
                onClick={() => handleVaultViewChange("list")}
                className={`flex items-center gap-1 px-2 py-1 rounded-md transition-colors cursor-pointer ${
                  vaultViewMode === "list"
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
                onClick={() => handleVaultViewChange("grid")}
                className={`flex items-center gap-1 px-2 py-1 rounded-md transition-colors cursor-pointer ${
                  vaultViewMode === "grid"
                    ? "bg-surface-raised text-foreground font-medium"
                    : "text-muted-foreground hover:text-foreground"
                }`}
                aria-label={t.clips.viewGrid}
              >
                <LayoutGrid className="size-3.5" />
                <span className="hidden sm:inline">{t.clips.viewGrid}</span>
              </button>
            </div>
          )}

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

      {/* Row 2 (Vault mode only): Folder Filter Pills */}
      {activeMode === "vault" && (
        <div className="flex items-center gap-1.5 overflow-x-auto py-0.5 text-xs">
          <button
            type="button"
            onClick={() => setSelectedFolderFilter("all")}
            className={`px-2.5 py-1 rounded-full border shrink-0 transition-colors cursor-pointer ${
              selectedFolderFilter === "all"
                ? "bg-primary/20 border-primary/50 text-foreground font-medium"
                : "bg-surface/80 border-border text-muted-foreground hover:text-foreground"
            }`}
          >
            {t.clips.allClips} ({activeVaultClips.length})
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
              <Star className="size-3 text-amber-500 dark:text-amber-400 fill-current" />
              <span>{t.clips.favorites}</span>
              <span className="text-[10px] opacity-70">({favoritesCount})</span>
            </button>
          )}

          {folders.map((folder) => {
            const count = activeVaultClips.filter((c) => c.folder_id === folder.id).length;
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

          {archivedClips.length > 0 && (
            <button
              type="button"
              onClick={() => setSelectedFolderFilter("archived")}
              className={`px-2.5 py-1 rounded-full border shrink-0 inline-flex items-center gap-1 transition-colors cursor-pointer ${
                selectedFolderFilter === "archived"
                  ? "bg-surface-raised border-border-strong text-foreground font-medium"
                  : "bg-surface/80 border-border text-muted-foreground hover:text-foreground"
              }`}
            >
              <Archive className="size-3 shrink-0" />
              <span>{t.clips.archived}</span>
              <span className="text-[10px] opacity-70">({archivedClips.length})</span>
            </button>
          )}
        </div>
      )}

      {/* Main Content */}
      {isLoading ? (
        <div className="py-20 flex items-center justify-center gap-2 text-xs text-muted-foreground font-mono">
          <Loader2 className="size-4 animate-spin text-primary" />
          <span>{t.common.loading}</span>
        </div>
      ) : activeMode === "inbox" ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Left: Triage Inbox Queue */}
          <div className="lg:col-span-7 min-w-0 space-y-3">
            {searchInputBar}

            {inboxClips.length === 0 ? (
              <div className="liquid-lens rounded-2xl p-10 text-center space-y-2.5">
                <div className="size-10 rounded-2xl bg-primary/10 border border-primary/25 text-primary mx-auto flex items-center justify-center">
                  <Inbox className="size-5" />
                </div>
                <h3 className="text-sm font-semibold text-foreground">
                  {normalizedQuery ? t.clips.emptyState : t.clips.triage.inboxClearTitle}
                </h3>
                {!normalizedQuery && (
                  <>
                    <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                      {t.clips.triage.inboxClearDesc}
                    </p>
                    <div className="pt-1">
                      <button
                        type="button"
                        onClick={() => handleModeChange("vault")}
                        className="px-3.5 py-1.5 rounded-xl bg-primary/15 hover:bg-primary/25 border border-primary/35 text-primary text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <FolderIcon className="size-3.5" />
                        <span>{t.clips.triage.openVault}</span>
                      </button>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <>
                <p className="text-[11px] text-muted-foreground px-1">
                  {t.clips.triage.hint}
                </p>
                <div className="space-y-2.5">
                  {inboxClips.map((clip) => (
                    <ClipInboxCard
                      key={clip.id}
                      clip={clip}
                      folder={clip.folder_id ? folderMap.get(clip.folder_id) : undefined}
                      allFolders={folders}
                      linkedTask={linkedTaskByClipId.get(clip.id)}
                      isSelected={activeDesktopClip?.id === clip.id}
                      onSelect={handleOpenClip}
                      onToggleFavorite={handleToggleFavorite}
                      onFileToFolder={handleTriageFileToFolder}
                      onKeepInVault={handleTriageKeepInVault}
                      onSendToTask={handleConvertToTask}
                      onOpenLinkedTask={onOpenTask}
                      onArchive={(c) => handleSetVaultState(c, "archived")}
                      onOpenImage={(src) => setLightboxSrc(src)}
                    />
                  ))}
                </div>
              </>
            )}
          </div>

          {desktopInspectorColumn}
        </div>
      ) : vaultViewMode === "list" ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Left: Vault Master List (Grouped by Folder on "All", Flat on specific filters) */}
          <div className="lg:col-span-7 min-w-0 space-y-3">
            {searchInputBar}

            {vaultFilteredClips.length === 0 ? (
              <div className="py-12 text-center text-xs text-muted-foreground liquid-lens rounded-2xl">
                {t.clips.emptyState}
              </div>
            ) : selectedFolderFilter === "all" ? (
              vaultFolderGroups.map((group) => {
                const isCollapsed = Boolean(collapsedFolders[group.key]);

                return (
                  <div key={group.key} className="liquid-lens rounded-2xl overflow-hidden">
                    <button
                      type="button"
                      onClick={() =>
                        setCollapsedFolders((prev) => ({
                          ...prev,
                          [group.key]: !prev[group.key],
                        }))
                      }
                      className={`${
                        singleFolderGroup ? "hidden lg:flex" : "flex"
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
                          style={{ backgroundColor: group.color }}
                        />
                        <span className="text-foreground">{group.label}</span>
                      </div>
                      <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-surface border border-border text-muted-foreground">
                        {group.clips.length}
                      </span>
                    </button>

                    {(!isCollapsed || singleFolderGroup) && (
                      <div
                        className={`p-1.5 divide-y divide-border/50 ${
                          isCollapsed && singleFolderGroup ? "lg:hidden" : ""
                        }`}
                      >
                        {group.clips.map((clip) => (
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
            ) : (
              <div className="liquid-lens rounded-2xl overflow-hidden">
                <div className="p-1.5 divide-y divide-border/50">
                  {vaultFilteredClips.map((clip) => (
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
              </div>
            )}
          </div>

          {desktopInspectorColumn}
        </div>
      ) : (
        <div className="space-y-3">
          {searchInputBar}

          {vaultFilteredClips.length === 0 ? (
            <div className="py-16 text-center text-xs text-muted-foreground liquid-lens rounded-2xl">
              {t.clips.emptyState}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {vaultFilteredClips.map((clip) => (
                <ClipCard
                  key={clip.id}
                  clip={clip}
                  folder={clip.folder_id ? folderMap.get(clip.folder_id) : undefined}
                  allFolders={folders}
                  linkedTask={linkedTaskByClipId.get(clip.id)}
                  onToggleFavorite={handleToggleFavorite}
                  onSetVaultState={handleSetVaultState}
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

      {/* Mobile Bottom-Sheet / Gallery Slide-Over Drawer Inspector */}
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
        defaultFolderId={isSpecificFolderSelected ? selectedFolderFilter : null}
        defaultStatus={
          activeMode === "vault" && isSpecificFolderSelected
            ? toClipKanbanStatus("vault")
            : toClipKanbanStatus("inbox")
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

      {createdTaskToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 left-1/2 -translate-x-1/2 z-40 max-w-[calc(100vw-2rem)] liquid-lens-raised border border-border-strong rounded-xl px-3 py-2 shadow-xl flex items-center gap-2.5 text-xs"
        >
          <span className="size-5 rounded-md bg-emerald-500/15 border border-emerald-500/35 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <Check className="size-3" />
          </span>
          <span className="text-foreground font-medium truncate max-w-[200px] sm:max-w-xs">
            {t.clips.actions.converted}
          </span>
          <button
            type="button"
            onClick={() => {
              const target = createdTaskToast;
              setCreatedTaskToast(null);
              onOpenTask(target);
            }}
            className="px-2 py-1 rounded-lg bg-primary/15 hover:bg-primary/25 border border-primary/35 text-primary font-medium shrink-0 cursor-pointer transition-colors"
          >
            {t.common.open}
          </button>
          <button
            type="button"
            onClick={() => setCreatedTaskToast(null)}
            className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-surface-sunken shrink-0 cursor-pointer transition-colors"
            aria-label={t.common.close}
          >
            <X className="size-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};
