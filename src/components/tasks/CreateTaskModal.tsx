import React, { useState, useEffect, useRef } from "react";
import { X, Plus } from "lucide-react";
import type { Priority, TaskStatus } from "../../types/database";
import type { CreateTaskInput } from "../../hooks/useTasks";
import { TagCombobox } from "./TagCombobox";
import { useTranslation } from "../../i18n/LanguageContext";

interface CreateTaskModalProps {
  isOpen: boolean;
  defaultStatus: TaskStatus;
  availableTags: string[];
  onClose: () => void;
  onSubmit: (input: CreateTaskInput) => Promise<void>;
}

export const CreateTaskModal: React.FC<CreateTaskModalProps> = ({
  isOpen,
  defaultStatus,
  availableTags,
  onClose,
  onSubmit,
}) => {
  const { t } = useTranslation();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<TaskStatus>(defaultStatus);
  const [priority, setPriority] = useState<Priority>("none");
  const [dueDate, setDueDate] = useState("");
  const [dueTime, setDueTime] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const titleRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTitle("");
      setDescription("");
      setStatus(defaultStatus);
      setPriority("none");
      setDueDate("");
      setDueTime("");
      setTags([]);
      setTimeout(() => titleRef.current?.focus(), 40);
    }
  }, [isOpen, defaultStatus]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setIsSubmitting(true);
    try {
      await onSubmit({
        title: title.trim(),
        description: description.trim() || null,
        status,
        priority,
        due_date: dueDate || null,
        due_time: dueTime || null,
        tags,
      });
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md liquid-lens-raised rounded-2xl border border-border-strong shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <h3 className="text-sm font-semibold text-foreground">{t.tasks.modal.createTitle}</h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-muted-foreground hover:text-foreground cursor-pointer"
            aria-label={t.common.close}
          >
            <X className="size-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs">
          <input
            ref={titleRef}
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={t.tasks.modal.titlePlaceholder}
            className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-border text-sm text-foreground placeholder:text-subtle-foreground outline-none focus:border-primary/60"
          />

          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={t.tasks.modal.descriptionPlaceholder}
            className="w-full px-3.5 py-2 rounded-xl bg-surface border border-border text-xs text-foreground placeholder:text-subtle-foreground outline-none focus:border-primary/60 resize-none"
          />

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-2xs font-mono text-muted-foreground uppercase">
                {t.tasks.sheet.status}
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as TaskStatus)}
                className="w-full px-3 py-2 rounded-xl bg-surface border border-border text-foreground outline-none focus:border-primary"
              >
                <option value="todo">{t.tasks.statuses.todo}</option>
                <option value="in_progress">{t.tasks.statuses.in_progress}</option>
                <option value="review">{t.tasks.statuses.review}</option>
                <option value="done">{t.tasks.statuses.done}</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-2xs font-mono text-muted-foreground uppercase">
                {t.tasks.sheet.priority}
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as Priority)}
                className="w-full px-3 py-2 rounded-xl bg-surface border border-border text-foreground outline-none focus:border-primary"
              >
                <option value="none">{t.tasks.priorities.none}</option>
                <option value="low">{t.tasks.priorities.low}</option>
                <option value="medium">{t.tasks.priorities.medium}</option>
                <option value="high">{t.tasks.priorities.high}</option>
                <option value="urgent">{t.tasks.priorities.urgent}</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-2xs font-mono text-muted-foreground uppercase">
                {t.tasks.sheet.dueDate}
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-surface border border-border text-foreground font-mono outline-none focus:border-primary"
              />
            </div>

            <div className="space-y-1">
              <label className="text-2xs font-mono text-muted-foreground uppercase">
                {t.tasks.sheet.dueTime}
              </label>
              <input
                type="time"
                value={dueTime}
                onChange={(e) => setDueTime(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-surface border border-border text-foreground font-mono outline-none focus:border-primary"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-2xs font-mono text-muted-foreground uppercase">
              {t.tasks.sheet.tags}
            </label>
            <TagCombobox
              availableTags={availableTags}
              selectedTags={tags}
              placeholder={t.tasks.sheet.tagPlaceholder}
              createLabel={t.tasks.sheet.createTag}
              onAddTag={(tag) => setTags((prev) => (prev.includes(tag) ? prev : [...prev, tag]))}
              onRemoveTag={(tag) => setTags((prev) => prev.filter((item) => item !== tag))}
            />
          </div>

          <div className="pt-2 flex justify-end gap-2 border-t border-border">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-xl border border-border text-muted-foreground hover:text-foreground cursor-pointer"
            >
              {t.common.cancel}
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !title.trim()}
              className="px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-primary-foreground font-semibold inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
            >
              <Plus className="size-3.5" />
              <span>{t.tasks.modal.createButton}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
