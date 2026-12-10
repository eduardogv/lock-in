import React, { useState, useMemo, useEffect } from "react";
import {
  Plus,
  List,
  Kanban,
  ListTodo,
  Search,
  Loader2,
  Eye,
  EyeOff,
  Folder as FolderIcon,
} from "lucide-react";
import type { Folder, Task, TaskStatus, Priority } from "../../types/database";
import { useTasks, useCreateTask, useUpdateTask, useDeleteTask } from "../../hooks/useTasks";
import { useFolders } from "../../hooks/useFolders";
import { useClips } from "../../hooks/useClips";
import { resolveTaskFolderId, toLocalDateIso } from "../../lib/utils";
import { useTranslation } from "../../i18n/LanguageContext";
import { TaskListView } from "./TaskListView";
import { TaskKanbanBoard } from "./TaskKanbanBoard";
import { TaskDetailSheet } from "./TaskDetailSheet";
import { CreateTaskModal } from "./CreateTaskModal";
import { ImageLightbox } from "../common/ImageLightbox";

interface TaskBoardProps {
  externalSelectedTask?: Task | null;
  onClearExternalSelectedTask?: () => void;
  externalCreateTrigger?: number;
}

export const TaskBoard: React.FC<TaskBoardProps> = ({
  externalSelectedTask,
  onClearExternalSelectedTask,
  externalCreateTrigger,
}) => {
  const { t } = useTranslation();
  const { data: tasks = [], isLoading } = useTasks();
  const { data: folders = [] } = useFolders();
  const { data: clips = [] } = useClips();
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

  const [search, setSearch] = useState("");
  const [priorityFilter, setPriorityFilter] = useState<Priority | "all">("all");
  const [selectedFolderFilter, setSelectedFolderFilter] = useState<string>("all");
  const [showDone, setShowDone] = useState(true);

  useEffect(() => {
    if (externalSelectedTask) {
      setSelectedTaskId(externalSelectedTask.id);
      setIsDrawerOpen(true);
      onClearExternalSelectedTask?.();
    }
  }, [externalSelectedTask, onClearExternalSelectedTask]);

  useEffect(() => {
    if (externalCreateTrigger && externalCreateTrigger > 0) {
      setCreateModalStatus("todo");
      setIsCreateModalOpen(true);
    }
  }, [externalCreateTrigger]);

  const folderById = useMemo(() => new Map(folders.map((f) => [f.id, f])), [folders]);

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

  const metrics = useMemo(() => {
    const openTasks = rootTasks.filter((item) => item.status !== "done");
    const todayIso = toLocalDateIso(new Date());
    const forToday = openTasks.filter((item) => item.due_date === todayIso).length;
    const overdue = openTasks.filter((item) => item.due_date && item.due_date < todayIso).length;
    return { open: openTasks.length, today: forToday, overdue };
  }, [rootTasks]);

  const filteredTasks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rootTasks.filter((item) => {
      if (priorityFilter !== "all" && item.priority !== priorityFilter) return false;
      if (!showDone && viewMode === "list" && item.status === "done") return false;

      if (selectedFolderFilter === "unfiled") {
        if (folderByTaskId.has(item.id)) return false;
      } else if (selectedFolderFilter !== "all") {
        if (folderByTaskId.get(item.id)?.id !== selectedFolderFilter) return false;
      }

      if (q) {
        const matchTitle = item.title.toLowerCase().includes(q);
        const matchDesc = item.description?.toLowerCase().includes(q) || false;
        const matchTags = item.tags?.some((tag) => tag.toLowerCase().includes(q)) || false;
        const matchFolder =
          folderByTaskId.get(item.id)?.name.toLowerCase().includes(q) || false;
        if (!matchTitle && !matchDesc && !matchTags && !matchFolder) return false;
      }
      return true;
    });
  }, [rootTasks, search, priorityFilter, selectedFolderFilter, folderByTaskId, showDone, viewMode]);

  const selectedTask = useMemo(
    () => (selectedTaskId ? tasks.find((item) => item.id === selectedTaskId) || null : null),
    [tasks, selectedTaskId]
  );

  // On desktop List view (Master-Detail), always keep a visible task in the right inspector
  const activeDesktopTask = useMemo(() => {
    if (selectedTask) {
      if (selectedTask.parent_id) return selectedTask;
      if (filteredTasks.some((item) => item.id === selectedTask.id)) return selectedTask;
    }
    return filteredTasks[0] || null;
  }, [selectedTask, filteredTasks]);

  const activeDesktopFolder = activeDesktopTask
    ? folderByTaskId.get(activeDesktopTask.parent_id || activeDesktopTask.id)
    : undefined;

  const drawerFolder = selectedTask
    ? folderByTaskId.get(selectedTask.parent_id || selectedTask.id)
    : undefined;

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
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-surface-raised border border-border flex items-center justify-center shadow-sm">
            <ListTodo className="size-5 text-primary" />
          </div>
          <div>
            <h2 className="text-xl font-bold tracking-tight text-foreground">{t.tasks.title}</h2>
            <p className="text-xs text-muted-foreground font-mono">
              {t.tasks.meta(metrics.open, metrics.today, metrics.overdue)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="flex items-center p-1 rounded-xl bg-surface border border-border text-xs">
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
              <span>{t.tasks.viewList}</span>
            </button>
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
              <span>{t.tasks.viewKanban}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setCreateModalStatus("todo");
              setIsCreateModalOpen(true);
            }}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-background text-xs font-semibold shadow-md transition-all cursor-pointer"
          >
            <Plus className="size-4" />
            <span>{t.tasks.addTask}</span>
          </button>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 liquid-lens p-3 rounded-xl">
        <div className="relative flex-1">
          <Search className="size-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.tasks.searchPlaceholder}
            className="w-full pl-9 pr-3 py-1.5 rounded-lg bg-background border border-border text-xs text-foreground placeholder:text-subtle-foreground outline-none focus:border-primary/60"
          />
        </div>

        <div className="flex items-center gap-2">
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as Priority | "all")}
            className="px-3 py-1.5 rounded-lg bg-background border border-border text-xs text-foreground outline-none focus:border-primary/60 cursor-pointer"
          >
            <option value="all">{t.tasks.priorityAll}</option>
            <option value="urgent">{t.tasks.priorities.urgent}</option>
            <option value="high">{t.tasks.priorities.high}</option>
            <option value="medium">{t.tasks.priorities.medium}</option>
            <option value="low">{t.tasks.priorities.low}</option>
            <option value="none">{t.tasks.priorities.none}</option>
          </select>

          <button
            type="button"
            onClick={() => setShowDone((prev) => !prev)}
            className={`px-3 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
              showDone
                ? "bg-surface border-border text-foreground"
                : "bg-background border-border text-muted-foreground"
            }`}
          >
            {showDone ? <Eye className="size-3.5 text-primary" /> : <EyeOff className="size-3.5" />}
            <span>{showDone ? t.tasks.hideDone : t.tasks.showDone}</span>
          </button>
        </div>
      </div>

      {/* Folder Filter Pills (touch-friendly horizontal scroll on iPhone + desktop) */}
      {folders.length > 0 && (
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
            {t.clips.unfiled} ({rootTasks.filter((tsk) => !folderByTaskId.has(tsk.id)).length})
          </button>
        </div>
      )}

      {/* Content */}
      {isLoading ? (
        <div className="py-20 flex items-center justify-center gap-2 text-xs text-muted-foreground font-mono">
          <Loader2 className="size-4 animate-spin text-primary" />
          <span>{t.common.loading}</span>
        </div>
      ) : viewMode === "list" ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left: Compact Task List */}
          <div className="lg:col-span-7 min-w-0">
            <TaskListView
              tasks={filteredTasks}
              allTasks={tasks}
              showDone={showDone}
              selectedTaskId={activeDesktopTask?.id ?? null}
              folderByTaskId={folderByTaskId}
              onToggleStatus={handleToggleStatus}
              onOpenTask={handleOpenTask}
              onDeleteTask={handleDeleteTask}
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
