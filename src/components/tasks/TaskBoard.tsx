import React, { useState, useMemo, useEffect } from "react";
import { Plus, List, Kanban, Loader2, Inbox } from "lucide-react";
import type { Clip, Folder, Task, TaskStatus } from "../../types/database";
import { useTasks, useCreateTask, useUpdateTask, useDeleteTask } from "../../hooks/useTasks";
import { useFolders } from "../../hooks/useFolders";
import { useClips, useUpdateClip } from "../../hooks/useClips";
import { resolveTaskFolderId, getClipVaultState } from "../../lib/utils";
import { useTranslation } from "../../i18n/LanguageContext";
import { TaskListView, TASK_STATUS_GROUP_ORDER } from "./TaskListView";
import { TaskKanbanBoard } from "./TaskKanbanBoard";
import { TaskDetailSheet } from "./TaskDetailSheet";
import { CreateTaskModal } from "./CreateTaskModal";
import { ImageLightbox } from "../common/ImageLightbox";

interface TaskBoardProps {
  externalSelectedTask?: Task | null;
  onClearExternalSelectedTask?: () => void;
  externalCreateTrigger?: number;
  onOpenClip?: (clip: Clip) => void;
  onOpenClipsInbox?: () => void;
}

export const TaskBoard: React.FC<TaskBoardProps> = ({
  externalSelectedTask,
  onClearExternalSelectedTask,
  externalCreateTrigger,
  onOpenClip,
  onOpenClipsInbox,
}) => {
  const { t } = useTranslation();
  const { data: tasks = [], isLoading } = useTasks();
  const { data: folders = [] } = useFolders();
  const { data: clips = [] } = useClips();
  const updateClip = useUpdateClip();
  const createTask = useCreateTask();
  const updateTask = useUpdateTask();
  const deleteTask = useDeleteTask();

  const [viewMode, setViewMode] = useState<"list" | "kanban">(() => {
    try {
      const saved = localStorage.getItem("lockin_tasks_view");
      if (saved === "list" || saved === "kanban") return saved;
    } catch {
      // Ignore storage errors
    }
    return "list";
  });

  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [createModalStatus, setCreateModalStatus] = useState<TaskStatus>("todo");
  const [lightboxSrc, setLightboxSrc] = useState<string | null>(null);

  const [selectedFolderFilter, setSelectedFolderFilter] = useState<string>("all");

  useEffect(() => {
    if (externalCreateTrigger && externalCreateTrigger > 0) {
      setCreateModalStatus("todo");
      setIsCreateModalOpen(true);
    }
  }, [externalCreateTrigger]);

  const folderById = useMemo(() => new Map(folders.map((f) => [f.id, f])), [folders]);

  const clipById = useMemo(() => new Map(clips.map((c) => [c.id, c])), [clips]);

  const inboxClipsCount = useMemo(
    () => clips.filter((c) => getClipVaultState(c.kanban_status) === "inbox").length,
    [clips]
  );

  const folderByTaskId = useMemo(() => {
    const clipFolderById = new Map<string, string | null>(
      clips.map((c) => [c.id, c.folder_id])
    );
    const folderIdByLowerName = new Map<string, string>(
      folders.map((f) => [f.name.trim().toLowerCase(), f.id])
    );
    const map = new Map<string, Folder>();
    for (const task of tasks) {
      if (task.parent_id) continue;
      const folderId = resolveTaskFolderId(task, clipFolderById, folderIdByLowerName);
      if (folderId) {
        const folder = folderById.get(folderId);
        if (folder) map.set(task.id, folder);
      }
    }
    return map;
  }, [tasks, clips, folders, folderById]);

  useEffect(() => {
    if (!externalSelectedTask) return;
    setSelectedTaskId(externalSelectedTask.id);
    const rootId = externalSelectedTask.parent_id || externalSelectedTask.id;
    const taskFolderId = folderByTaskId.get(rootId)?.id;
    if (selectedFolderFilter !== "all") {
      const matchesFilter =
        selectedFolderFilter === "unfiled"
          ? !taskFolderId
          : taskFolderId === selectedFolderFilter;
      if (!matchesFilter) {
        setSelectedFolderFilter("all");
      }
    }
    const shouldOpenDrawer =
      viewMode === "kanban" ||
      (typeof window !== "undefined" && window.innerWidth < 1024);
    setIsDrawerOpen(shouldOpenDrawer);
    onClearExternalSelectedTask?.();
  }, [
    externalSelectedTask,
    folderByTaskId,
    selectedFolderFilter,
    viewMode,
    onClearExternalSelectedTask,
  ]);

  const rootTasks = useMemo(() => tasks.filter((item) => !item.parent_id), [tasks]);

  const handleViewChange = (mode: "list" | "kanban") => {
    setViewMode(mode);
    setIsDrawerOpen(false);
    try {
      localStorage.setItem("lockin_tasks_view", mode);
    } catch {
      // Ignore storage errors
    }
  };

  const filteredTasks = useMemo(() => {
    return rootTasks.filter((item) => {
      if (selectedFolderFilter === "unfiled") {
        return !folderByTaskId.has(item.id);
      }
      if (selectedFolderFilter !== "all") {
        return folderByTaskId.get(item.id)?.id === selectedFolderFilter;
      }
      return true;
    });
  }, [rootTasks, selectedFolderFilter, folderByTaskId]);

  const unfiledCount = useMemo(
    () => rootTasks.filter((tsk) => !folderByTaskId.has(tsk.id)).length,
    [rootTasks, folderByTaskId]
  );

  const openCount = useMemo(
    () => rootTasks.filter((item) => item.status !== "done").length,
    [rootTasks]
  );

  const selectedTask = useMemo(
    () => (selectedTaskId ? tasks.find((item) => item.id === selectedTaskId) || null : null),
    [tasks, selectedTaskId]
  );

  const firstVisualTask = useMemo(() => {
    for (const group of TASK_STATUS_GROUP_ORDER) {
      const match = filteredTasks.find((item) => item.status === group.status);
      if (match) return match;
    }
    return filteredTasks[0] || null;
  }, [filteredTasks]);

  // On desktop List view (Master-Detail), always keep a visible task in the right inspector
  const activeDesktopTask = useMemo(() => {
    if (selectedTask) {
      if (selectedTask.parent_id) return selectedTask;
      if (filteredTasks.some((item) => item.id === selectedTask.id)) return selectedTask;
    }
    return firstVisualTask;
  }, [selectedTask, filteredTasks, firstVisualTask]);

  const activeDesktopFolder = activeDesktopTask
    ? folderByTaskId.get(activeDesktopTask.parent_id || activeDesktopTask.id)
    : undefined;

  const drawerFolder = selectedTask
    ? folderByTaskId.get(selectedTask.parent_id || selectedTask.id)
    : undefined;

  const activeDesktopSourceClip = activeDesktopTask?.source_clip_id
    ? clipById.get(activeDesktopTask.source_clip_id) || null
    : null;

  const drawerSourceClip = selectedTask?.source_clip_id
    ? clipById.get(selectedTask.source_clip_id) || null
    : null;

  const handleUpdateClipFolder = (clipId: string, folderId: string | null) => {
    updateClip.mutate({ id: clipId, folder_id: folderId });
  };

  const allExistingTags = useMemo(() => {
    const set = new Set<string>();
    tasks.forEach((item) =>
      (item.tags || []).forEach((tag) => {
        const clean = tag.trim().toLowerCase();
        if (clean) set.add(clean);
      })
    );
    folders.forEach((f) => {
      const clean = f.name.trim().toLowerCase();
      if (clean) set.add(clean);
    });
    return Array.from(set).sort();
  }, [tasks, folders]);

  const handleOpenTask = (task: Task) => {
    setSelectedTaskId(task.id);
    // On mobile (< 1024px) or Kanban mode, open the bottom-sheet / slide-over drawer
    if (viewMode === "kanban" || (typeof window !== "undefined" && window.innerWidth < 1024)) {
      setIsDrawerOpen(true);
    }
  };

  const handleToggleStatus = async (task: Task) => {
    const nextStatus: TaskStatus = task.status === "done" ? "todo" : "done";
    await updateTask.mutateAsync({ id: task.id, status: nextStatus });
  };

  const handleMoveStatus = async (task: Task, nextStatus: TaskStatus) => {
    if (task.status === nextStatus) return;
    await updateTask.mutateAsync({ id: task.id, status: nextStatus });
  };

  const handleDeleteTask = async (task: Task) => {
    await deleteTask.mutateAsync(task);
    if (selectedTaskId === task.id) {
      setSelectedTaskId(null);
      setIsDrawerOpen(false);
    }
  };

  const handleUpdateTask = async (id: string, updates: Partial<Task>) => {
    await updateTask.mutateAsync({ id, ...updates });
  };

  const handleCreateSubtask = async (parentId: string, title: string) => {
    await createTask.mutateAsync({
      title,
      parent_id: parentId,
      status: "todo",
      priority: "none",
    });
  };

  const handleQuickCreate = (title: string, status: TaskStatus) => {
    const activeFolder =
      selectedFolderFilter !== "all" && selectedFolderFilter !== "unfiled"
        ? folderById.get(selectedFolderFilter)
        : undefined;
    createTask.mutate({
      title,
      status,
      tags: activeFolder ? [activeFolder.name.trim().toLowerCase()] : [],
    });
  };

  return (
    <div className="space-y-3">
      {/* Compact Top Bar: Folder Filter Pills + View Toggle + New Task */}
      <div className="flex items-center justify-between gap-2">
        {folders.length > 0 ? (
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
              {t.common.all} ({rootTasks.length})
            </button>

            {folders.map((folder) => {
              const count = rootTasks.filter(
                (tsk) => folderByTaskId.get(tsk.id)?.id === folder.id
              ).length;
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
        ) : (
          <span className="text-xs font-mono text-muted-foreground">
            {openCount} {t.tasks.title.toLowerCase()}
          </span>
        )}

        <div className="flex items-center gap-1.5 shrink-0">
          {inboxClipsCount > 0 && onOpenClipsInbox && (
            <button
              type="button"
              onClick={onOpenClipsInbox}
              className="h-7 px-2 rounded-lg bg-surface hover:bg-surface-raised border border-border text-muted-foreground hover:text-foreground text-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              title={t.tasks.openClipsInbox}
              aria-label={t.tasks.openClipsInbox}
            >
              <Inbox className="size-3.5 text-primary shrink-0" />
              <span className="hidden md:inline">{t.tasks.clipsInbox}</span>
              <span className="px-1 py-0.5 rounded text-[10px] font-mono leading-none bg-primary/15 text-primary">
                {inboxClipsCount}
              </span>
            </button>
          )}

          <div className="flex items-center p-0.5 rounded-lg bg-surface border border-border text-[11px]">
            <button
              type="button"
              onClick={() => handleViewChange("list")}
              className={`flex items-center gap-1 px-2 py-1 rounded-md transition-colors cursor-pointer ${
                viewMode === "list"
                  ? "bg-surface-raised text-foreground font-medium"
                  : "text-muted-foreground hover:text-foreground"
              }`}
              aria-label={t.tasks.viewList}
            >
              <List className="size-3.5" />
              <span className="hidden sm:inline">{t.tasks.viewList}</span>
            </button>
            <button
              type="button"
              onClick={() => handleViewChange("kanban")}
              className={`flex items-center gap-1 px-2 py-1 rounded-md transition-colors cursor-pointer ${
                viewMode === "kanban"
                  ? "bg-surface-raised text-foreground font-medium"
                  : "text-muted-foreground hover:text-foreground"
              }`}
              aria-label={t.tasks.viewKanban}
            >
              <Kanban className="size-3.5" />
              <span className="hidden sm:inline">{t.tasks.viewKanban}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setCreateModalStatus("todo");
              setIsCreateModalOpen(true);
            }}
            className="h-7 px-2 sm:px-2.5 rounded-lg bg-primary/15 hover:bg-primary/25 border border-primary/35 text-primary text-xs font-medium inline-flex items-center gap-1 transition-colors cursor-pointer"
            aria-label={t.tasks.addTask}
          >
            <Plus className="size-3.5" />
            <span className="hidden sm:inline">{t.tasks.addTask}</span>
          </button>
        </div>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="py-20 flex items-center justify-center gap-2 text-xs text-muted-foreground font-mono">
          <Loader2 className="size-4 animate-spin text-primary" />
          <span>{t.common.loading}</span>
        </div>
      ) : viewMode === "list" ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Left: Compact Task List */}
          <div className="lg:col-span-7 min-w-0">
            <TaskListView
              tasks={filteredTasks}
              selectedTaskId={activeDesktopTask?.parent_id ?? activeDesktopTask?.id ?? null}
              onSelectTaskId={(id) => setSelectedTaskId(id)}
              keyboardNavEnabled={
                viewMode === "list" && !isCreateModalOpen && !isDrawerOpen && !lightboxSrc
              }
              onToggleStatus={handleToggleStatus}
              onOpenTask={handleOpenTask}
              onQuickCreate={handleQuickCreate}
            />
          </div>

          {/* Right: Always-open Master-Detail Inspector on Desktop (lg+) */}
          <div className="hidden lg:block lg:col-span-5 lg:sticky lg:top-[68px]">
            {activeDesktopTask ? (
              <TaskDetailSheet
                task={activeDesktopTask}
                allTasks={tasks}
                availableTags={allExistingTags}
                isOpen={true}
                variant="inline"
                folderName={activeDesktopFolder?.name || null}
                folderColor={activeDesktopFolder?.color || null}
                sourceClip={activeDesktopSourceClip}
                folders={folders}
                onOpenClip={onOpenClip}
                onUpdateClipFolder={handleUpdateClipFolder}
                onClose={() => setSelectedTaskId(null)}
                onOpenTask={(tsk) => setSelectedTaskId(tsk.id)}
                onUpdateTask={handleUpdateTask}
                onDeleteTask={handleDeleteTask}
                onCreateSubtask={handleCreateSubtask}
                onToggleSubtask={handleToggleStatus}
                onOpenImage={(src) => setLightboxSrc(src)}
              />
            ) : (
              <div className="liquid-lens rounded-2xl p-10 text-center text-xs text-muted-foreground">
                {t.tasks.emptyState}
              </div>
            )}
          </div>
        </div>
      ) : (
        <TaskKanbanBoard
          tasks={filteredTasks}
          allTasks={tasks}
          onToggleStatus={handleToggleStatus}
          onMoveTask={handleMoveStatus}
          onDeleteTask={handleDeleteTask}
          onOpenTask={handleOpenTask}
          onOpenImage={(src) => setLightboxSrc(src)}
          onOpenCreateModal={(status) => {
            setCreateModalStatus(status);
            setIsCreateModalOpen(true);
          }}
        />
      )}

      {/* Drawer / Mobile Bottom-Sheet (used on < lg in List mode, and on all viewports in Kanban mode) */}
      <TaskDetailSheet
        task={selectedTask}
        allTasks={tasks}
        availableTags={allExistingTags}
        isOpen={isDrawerOpen && Boolean(selectedTask)}
        variant="drawer"
        folderName={drawerFolder?.name || null}
        folderColor={drawerFolder?.color || null}
        sourceClip={drawerSourceClip}
        folders={folders}
        onOpenClip={onOpenClip}
        onUpdateClipFolder={handleUpdateClipFolder}
        onClose={() => setIsDrawerOpen(false)}
        onOpenTask={(tsk) => setSelectedTaskId(tsk.id)}
        onUpdateTask={handleUpdateTask}
        onDeleteTask={handleDeleteTask}
        onCreateSubtask={handleCreateSubtask}
        onToggleSubtask={handleToggleStatus}
        onOpenImage={(src) => setLightboxSrc(src)}
      />

      <CreateTaskModal
        isOpen={isCreateModalOpen}
        defaultStatus={createModalStatus}
        availableTags={allExistingTags}
        onClose={() => setIsCreateModalOpen(false)}
        onSubmit={async (input) => {
          await createTask.mutateAsync(input);
        }}
      />

      <ImageLightbox src={lightboxSrc} onClose={() => setLightboxSrc(null)} />
    </div>
  );
};
