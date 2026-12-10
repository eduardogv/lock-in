import React, { useState } from "react";
import { ChevronDown, ChevronRight, Plus } from "lucide-react";
import type { Folder, Task, TaskStatus } from "../../types/database";
import { TaskRow } from "./TaskRow";
import { useTranslation } from "../../i18n/LanguageContext";

interface TaskListViewProps {
  tasks: Task[];
  allTasks: Task[];
  showDone: boolean;
  selectedTaskId?: string | null;
  folderByTaskId?: Map<string, Folder>;
  onToggleStatus: (task: Task) => void;
  onOpenTask: (task: Task) => void;
  onDeleteTask: (task: Task) => void;
  onQuickCreate: (title: string, status: TaskStatus) => void;
}

const GROUP_ORDER: { status: TaskStatus; dotClass: string }[] = [
  { status: "todo", dotClass: "bg-zinc-400" },
  { status: "in_progress", dotClass: "bg-blue-400" },
  { status: "review", dotClass: "bg-amber-400" },
  { status: "done", dotClass: "bg-emerald-400" },
];

export const TaskListView: React.FC<TaskListViewProps> = ({
  tasks,
  allTasks,
  showDone,
  selectedTaskId,
  folderByTaskId,
  onToggleStatus,
  onOpenTask,
  onDeleteTask,
  onQuickCreate,
}) => {
  const { t } = useTranslation();
  const [collapsed, setCollapsed] = useState<Record<TaskStatus, boolean>>({
    todo: false,
    in_progress: false,
    review: false,
    done: false,
  });
  const [inlineInput, setInlineInput] = useState("");

  const visibleGroups = GROUP_ORDER.filter((g) => showDone || g.status !== "done");

  const getSubtaskCounts = (taskId: string) => {
    const children = allTasks.filter((item) => item.parent_id === taskId);
    return {
      total: children.length,
      done: children.filter((c) => c.status === "done").length,
    };
  };

  return (
    <div className="space-y-4">
      {/* Quick inline add bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const trimmed = inlineInput.trim();
          if (!trimmed) return;
          onQuickCreate(trimmed, "todo");
          setInlineInput("");
        }}
        className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl liquid-lens"
      >
        <Plus className="size-4 text-primary shrink-0" />
        <input
          type="text"
          value={inlineInput}
          onChange={(e) => setInlineInput(e.target.value)}
          placeholder={t.dashboard.quickCapturePlaceholderTask}
          className="flex-1 bg-transparent text-sm text-foreground placeholder:text-subtle-foreground outline-none"
        />
      </form>

      {tasks.length === 0 ? (
        <div className="py-12 text-center text-xs text-muted-foreground liquid-lens rounded-2xl">
          {t.tasks.emptyState}
        </div>
      ) : (
        visibleGroups.map((group) => {
          const groupTasks = tasks.filter((item) => item.status === group.status);
          if (groupTasks.length === 0) return null;
          const isCollapsed = collapsed[group.status];

          return (
            <div key={group.status} className="liquid-lens rounded-2xl overflow-hidden">
              <button
                type="button"
                onClick={() =>
                  setCollapsed((prev) => ({ ...prev, [group.status]: !prev[group.status] }))
                }
                className="w-full flex items-center justify-between px-4 py-3 bg-surface-sunken/40 hover:bg-surface-sunken/70 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  {isCollapsed ? (
                    <ChevronRight className="size-4 text-muted-foreground" />
                  ) : (
                    <ChevronDown className="size-4 text-muted-foreground" />
                  )}
                  <span className={`size-2 rounded-full ${group.dotClass}`} />
                  <span className="text-xs font-semibold text-foreground">
                    {t.tasks.statuses[group.status]}
                  </span>
                </div>
                <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-surface border border-border text-muted-foreground">
                  {groupTasks.length}
                </span>
              </button>

              {!isCollapsed && (
                <div className="p-2 divide-y divide-border/50">
                  {groupTasks.map((task) => (
                    <TaskRow
                      key={task.id}
                      task={task}
                      isSelected={selectedTaskId === task.id}
                      folder={folderByTaskId?.get(task.id)}
                      subtaskCount={getSubtaskCounts(task.id)}
                      onToggleStatus={onToggleStatus}
                      onOpen={onOpenTask}
                      onDelete={onDeleteTask}
                    />
                  ))}
                </div>
              )}
            </div>
          );
        })
      )}
    </div>
  );
};
