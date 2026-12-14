import React, { useState } from "react";
import { Plus } from "lucide-react";
import type { Task, TaskStatus } from "../../types/database";
import { TaskCard } from "./TaskCard";
import { useTranslation } from "../../i18n/LanguageContext";

interface TaskKanbanBoardProps {
  tasks: Task[];
  allTasks: Task[];
  onToggleStatus: (task: Task) => void;
  onMoveTask: (task: Task, status: TaskStatus) => void;
  onDeleteTask: (task: Task) => void;
  onOpenTask: (task: Task) => void;
  onOpenImage: (src: string) => void;
  onOpenCreateModal: (status: TaskStatus) => void;
}

const COLUMNS: { id: TaskStatus; dotClass: string }[] = [
  { id: "todo", dotClass: "bg-zinc-400" },
  { id: "in_progress", dotClass: "bg-blue-400" },
  { id: "review", dotClass: "bg-amber-400" },
  { id: "done", dotClass: "bg-emerald-400" },
];

export const TaskKanbanBoard: React.FC<TaskKanbanBoardProps> = ({
  tasks,
  allTasks,
  onToggleStatus,
  onMoveTask,
  onDeleteTask,
  onOpenTask,
  onOpenImage,
  onOpenCreateModal,
}) => {
  const { t } = useTranslation();
  const [mobileColumn, setMobileColumn] = useState<TaskStatus>("todo");

  const getSubtaskCounts = (taskId: string) => {
    const children = allTasks.filter((item) => item.parent_id === taskId);
    return {
      total: children.length,
      done: children.filter((c) => c.status === "done").length,
    };
  };

  const handleDragStart = (e: React.DragEvent, id: string) => {
    e.dataTransfer.setData("text/plain", id);
  };

  const handleDrop = (e: React.DragEvent, targetStatus: TaskStatus) => {
    e.preventDefault();
    const id = e.dataTransfer.getData("text/plain");
    const task = tasks.find((item) => item.id === id);
    if (task && task.status !== targetStatus) {
      onMoveTask(task, targetStatus);
    }
  };

  const renderColumn = (col: { id: TaskStatus; dotClass: string }, isMobile = false) => {
    const colTasks = tasks.filter((item) => item.status === col.id);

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
            <span className={`size-2 rounded-full ${col.dotClass}`} />
            <h3 className="text-xs font-semibold text-foreground">{t.tasks.statuses[col.id]}</h3>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-mono bg-background px-1.5 py-0.5 rounded text-muted-foreground border border-border">
              {colTasks.length}
            </span>
            <button
              type="button"
              onClick={() => onOpenCreateModal(col.id)}
              className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-foreground/[0.06] cursor-pointer"
              aria-label={t.tasks.addTask}
            >
              <Plus className="size-3.5" />
            </button>
          </div>
        </div>

        <div className="p-2.5 space-y-2.5 overflow-y-auto flex-1">
          {colTasks.length === 0 ? (
            <div className="text-center py-8 text-xs text-muted-foreground/60 border border-dashed border-border rounded-xl">
              {t.tasks.emptyColumn}
            </div>
          ) : (
            colTasks.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                subtaskCount={getSubtaskCounts(task.id)}
                onToggleStatus={onToggleStatus}
                onMoveStatus={onMoveTask}
                onDelete={onDeleteTask}
                onOpen={onOpenTask}
                onOpenImage={onOpenImage}
                onDragStart={handleDragStart}
              />
            ))
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-3">
      {/* Mobile Column Tabs (< md) */}
      <div className="md:hidden flex items-center gap-1.5 overflow-x-auto pb-1">
        {COLUMNS.map((col) => {
          const count = tasks.filter((item) => item.status === col.id).length;
          const isActive = mobileColumn === col.id;
          return (
            <button
              key={col.id}
              type="button"
              onClick={() => setMobileColumn(col.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-medium shrink-0 transition-colors cursor-pointer ${
                isActive
                  ? "bg-primary/20 border-primary/50 text-foreground"
                  : "bg-surface border-border text-muted-foreground"
              }`}
            >
              <span className={`size-2 rounded-full ${col.dotClass}`} />
              <span>{t.tasks.statuses[col.id]}</span>
              <span className="font-mono text-[10px] opacity-75">({count})</span>
            </button>
          );
        })}
      </div>

      {/* Mobile Single Active Column */}
      <div className="md:hidden">
        {renderColumn(COLUMNS.find((c) => c.id === mobileColumn) || COLUMNS[0], true)}
      </div>

      {/* Desktop 4-Column Board */}
      <div className="hidden md:grid md:grid-cols-4 gap-4 items-start">
        {COLUMNS.map((col) => renderColumn(col, false))}
      </div>
    </div>
  );
};
