import React, { useState, useEffect } from "react";
import { X, Folder as FolderIcon, Plus, Trash2, Check } from "lucide-react";
import type { Folder } from "../../types/database";
import { useCreateFolder, useUpdateFolder, useDeleteFolder } from "../../hooks/useFolders";
import { useTranslation } from "../../i18n/LanguageContext";
import { useConfirm } from "../../context/ConfirmContext";

interface FolderManagerModalProps {
  isOpen: boolean;
  folders: Folder[];
  onClose: () => void;
}

const FOLDER_COLORS = [
  "#8b87ff",
  "#06b6d4",
  "#10b981",
  "#f59e0b",
  "#f43f5e",
  "#ec4899",
  "#3b82f6",
  "#a855f7",
];

export const FolderManagerModal: React.FC<FolderManagerModalProps> = ({
  isOpen,
  folders,
  onClose,
}) => {
  const { t } = useTranslation();
  const confirm = useConfirm();
  const createFolder = useCreateFolder();
  const updateFolder = useUpdateFolder();
  const deleteFolder = useDeleteFolder();

  const [newName, setNewName] = useState("");
  const [newColor, setNewColor] = useState(FOLDER_COLORS[0]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    await createFolder.mutateAsync({
      name: trimmed,
      color: newColor,
      position: folders.length,
    });
    setNewName("");
  };

  const handleSaveRename = async (folder: Folder) => {
    const trimmed = editingName.trim();
    setEditingId(null);
    if (!trimmed || trimmed === folder.name) return;
    await updateFolder.mutateAsync({ id: folder.id, name: trimmed });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md liquid-lens-raised rounded-2xl border border-border-strong shadow-2xl overflow-hidden flex flex-col max-h-[85vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <div className="flex items-center gap-2">
            <FolderIcon className="size-4 text-primary" />
            <h3 className="text-sm font-semibold text-foreground">{t.clips.folders.title}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-muted-foreground hover:text-foreground cursor-pointer"
            aria-label={t.common.close}
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="p-5 space-y-5 overflow-y-auto">
          {/* Create Folder Form */}
          <form onSubmit={handleCreate} className="space-y-3">
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder={t.clips.folders.createPlaceholder}
                className="flex-1 px-3 py-2 rounded-xl bg-surface border border-border text-xs text-foreground placeholder:text-subtle-foreground outline-none focus:border-primary/60"
              />
              <button
                type="submit"
                disabled={!newName.trim() || createFolder.isPending}
                className="px-3.5 py-2 rounded-xl bg-primary hover:bg-primary-hover text-primary-foreground text-xs font-semibold flex items-center gap-1 disabled:opacity-50 cursor-pointer"
              >
                <Plus className="size-3.5" />
                <span>{t.clips.folders.createButton}</span>
              </button>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {FOLDER_COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setNewColor(color)}
                  className={`size-6 rounded-full transition-transform cursor-pointer ${
                    newColor === color ? "ring-2 ring-white scale-110" : "opacity-75 hover:opacity-100"
                  }`}
                  style={{ backgroundColor: color }}
                  aria-label={`Select color ${color}`}
                />
              ))}
            </div>
          </form>

          {/* Existing Folders List */}
          <div className="space-y-2">
            {folders.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-6 border border-dashed border-border rounded-xl">
                {t.clips.folders.empty}
              </p>
            ) : (
              folders.map((folder) => {
                const isEditing = editingId === folder.id;
                return (
                  <div
                    key={folder.id}
                    className="p-3 rounded-xl bg-surface border border-border space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <FolderIcon className="size-4 shrink-0" style={{ color: folder.color }} />
                        {isEditing ? (
                          <div className="flex items-center gap-1.5 flex-1">
                            <input
                              type="text"
                              autoFocus
                              value={editingName}
                              onChange={(e) => setEditingName(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") handleSaveRename(folder);
                                if (e.key === "Escape") setEditingId(null);
                              }}
                              onBlur={() => handleSaveRename(folder)}
                              placeholder={t.clips.folders.renamePlaceholder}
                              className="flex-1 px-2 py-1 rounded bg-background border border-primary/50 text-xs text-foreground outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => handleSaveRename(folder)}
                              className="p-1 text-emerald-600 dark:text-emerald-400 cursor-pointer"
                            >
                              <Check className="size-3.5" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(folder.id);
                              setEditingName(folder.name);
                            }}
                            className="text-xs font-medium text-foreground hover:text-primary truncate text-left cursor-pointer"
                          >
                            {folder.name}
                          </button>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={async () => {
                          const ok = await confirm({
                            title: folder.name,
                            description: t.clips.folders.deleteConfirm,
                            confirmLabel: t.common.delete,
                            variant: "danger",
                          });
                          if (ok) {
                            deleteFolder.mutate(folder.id);
                          }
                        }}
                        className="p-1.5 rounded-lg text-muted-foreground hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                        aria-label={t.common.delete}
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {FOLDER_COLORS.map((color) => (
                        <button
                          key={color}
                          type="button"
                          onClick={() => updateFolder.mutate({ id: folder.id, color })}
                          className={`size-4 rounded-full transition-transform cursor-pointer ${
                            folder.color === color ? "ring-2 ring-white scale-110" : "opacity-60 hover:opacity-100"
                          }`}
                          style={{ backgroundColor: color }}
                          aria-label={`Change folder color to ${color}`}
                        />
                      ))}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
