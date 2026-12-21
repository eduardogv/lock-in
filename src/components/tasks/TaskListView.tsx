import React, { useState, useMemo, useCallback, useEffect } from "react";
import { ChevronDown, ChevronRight, Plus } from "lucide-react";
import type { Task, TaskStatus } from "../../types/database";
import { TaskRow } from "./TaskRow";
import { useTranslation } from "../../i18n/LanguageContext";
import { useListKeyboardNavigation } from "../../hooks/useListKeyboardNavigation";

interface TaskListViewProps {
  tasks: Task[];
  selectedTaskId?: string | null;
  onSelectTaskId?: (id: string) => void;
  keyboardNavEnabled?: boolean;
  onToggleStatus: (task: Task) => void;
  onOpenTask: (task: Task) => void;
  onQuickCreate: (title: string, status: TaskStatus) => void;
}

export const TASK_STATUS_GROUP_ORDER: { status: TaskStatus; dotClass: string }[] = [
  { status: "todo", dotClass: "bg-zinc-400" },
  { status: "in_progress", dotClass: "bg-blue-400" },
  { status: "review", dotClass: "bg-amber-400" },
  { status: "done", dotClass: "bg-emerald-400" },
];

export const TaskListView: React.FC<TaskListViewProps> = ({
  tasks,
  selectedTaskId,
  onSelectTaskId,
  keyboardNavEnabled = false,
  onToggleStatus,
  onOpenTask,
  onQuickCreate,
}) => {
  const { t } = useTranslation();
  const [collapsed, setCollapsed] = useState<Record<TaskStatus, boolean>>({
    todo: false,
    in_progress: false,
    review: false,
    done: true,
  });
  const [inlineInput, setInlineInput] = useState("");

  useEffect(() => {
    if (!selectedTaskId) return;
    const match = tasks.find((item) => item.id === selectedTaskId);
    if (!match) return;
    setCollapsed((prev) =>
      prev[match.status] ? { ...prev, [match.status]: false } : prev
    );
  }, [selectedTaskId, tasks]);

  const nonEmptyGroups = useMemo(
    () => TASK_STATUS_GROUP_ORDER.filter((g) => tasks.some((item) => item.status === g.status)),
    [tasks]
  );
  const singleGroup = nonEmptyGroups.length === 1;

  const orderedVisibleTaskIds = useMemo(() => {
    const ids: string[] = [];
    for (const group of nonEmptyGroups) {
      if (collapsed[group.status]) continue;
      for (const item of tasks) {
        if (item.status === group.status) {
          ids.push(item.id);
        }
      }
    }
    return ids;
  }, [nonEmptyGroups, collapsed, tasks]);

  const handleKeyboardSelect = useCallback(
    (id: string) => {
      if (onSelectTaskId) {
        onSelectTaskId(id);
        return;
      }
      const found = tasks.find((item) => item.id === id);
      if (found) onOpenTask(found);
    },
    [onSelectTaskId, tasks, onOpenTask]
  );

  useListKeyboardNavigation({
    orderedIds: orderedVisibleTaskIds,
    selectedId: selectedTaskId ?? null,
    onSelect: handleKeyboardSelect,
    enabled: keyboardNavEnabled,
    rowAttr: "data-task-row-id",
  });

  return (
    <div className="space-y-3">
      {/* Quick inline add bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const trimmed = inlineInput.trim();
          if (!trimmed) return;
          onQuickCreate(trimmed, "todo");
          setInlineInput("");
        }}
        className="flex items-center gap-2 px-3.5 py-2 rounded-xl liquid-lens"
      >
        <Plus className="size-3.5 text-primary shrink-0" />
        <input
          type="text"
          value={inlineInput}
          onChange={(e) => setInlineInput(e.target.value)}
          placeholder={t.dashboard.quickCapturePlaceholderTask}
          className="flex-1 bg-transparent text-xs text-foreground placeholder:text-subtle-foreground outline-none"
        />
      </form>

      {tasks.length === 0 ? (
        <div className="py-12 text-center text-xs text-muted-foreground liquid-lens rounded-2xl">
          {t.tasks.emptyState}
        </div>
      ) : (
        nonEmptyGroups.map((group) => {
          const groupTasks = tasks.filter((item) => item.status === group.status);
          const isCollapsed = collapsed[group.status];

          return (
            <div key={group.status} className="liquid-lens rounded-2xl overflow-hidden">
              <button
                type="button"
                onClick={() =>
                  setCollapsed((prev) => ({ ...prev, [group.status]: !prev[group.status] }))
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
                  <span className={`size-2 rounded-full ${group.dotClass}`} />
                  <span className="text-foreground">{t.tasks.statuses[group.status]}</span>
                </div>
                <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-surface border border-border text-muted-foreground">
                  {groupTasks.length}
                </span>
              </button>

              {(!isCollapsed || singleGroup) && (
                <div
                  className={`p-1.5 divide-y divide-border/50 ${
                    isCollapsed && singleGroup ? "lg:hidden" : ""
                  }`}
                >
                  {groupTasks.map((task) => (
                    <TaskRow
                      key={task.id}
                      task={task}
                      isSelected={selectedTaskId === task.id}
                      onToggleStatus={onToggleStatus}
                      onOpen={onOpenTask}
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
