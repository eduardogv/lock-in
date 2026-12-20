import React, { useState, useEffect, useRef } from "react";
import { X, Link as LinkIcon, Image as ImageIcon, Upload, Loader2 } from "lucide-react";
import type { Clip, ClipKanbanStatus, ClipKind, Folder } from "../../types/database";
import { useCreateClip, useUpdateClip } from "../../hooks/useClips";
import { useTranslation } from "../../i18n/LanguageContext";
import {
  getClipVaultState,
  toClipKanbanStatus,
  type ClipVaultState,
} from "../../lib/utils";

interface ClipModalProps {
  isOpen: boolean;
  editingClip: Clip | null;
  folders: Folder[];
  defaultFolderId?: string | null;
  defaultStatus?: ClipKanbanStatus;
  onClose: () => void;
}

export const ClipModal: React.FC<ClipModalProps> = ({
  isOpen,
  editingClip,
  folders,
  defaultFolderId,
  defaultStatus = "inbox",
  onClose,
}) => {
  const { t } = useTranslation();
  const createClip = useCreateClip();
  const updateClip = useUpdateClip();

  const [kind, setKind] = useState<ClipKind>("url");
  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const [shortDescription, setShortDescription] = useState("");
  const [notes, setNotes] = useState("");
  const [folderId, setFolderId] = useState<string>("");
  const [vaultState, setVaultState] = useState<ClipVaultState>("inbox");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const firstInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg(null);
    if (editingClip) {
      setKind(editingClip.kind);
      setUrl(editingClip.url || "");
      setTitle(editingClip.title || "");
      setShortDescription(editingClip.short_description || "");
      setNotes(editingClip.notes || "");
      setFolderId(editingClip.folder_id || "");
      setVaultState(getClipVaultState(editingClip.kanban_status));
      setImageFile(null);
      setPreviewUrl(null);
    } else {
      setKind("url");
      setUrl("");
      setTitle("");
      setShortDescription("");
      setNotes("");
      setFolderId(defaultFolderId || "");
      setVaultState(getClipVaultState(defaultStatus));
      setImageFile(null);
      setPreviewUrl(null);
      setTimeout(() => firstInputRef.current?.focus(), 40);
    }
  }, [isOpen, editingClip, defaultFolderId, defaultStatus]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const isPending = createClip.isPending || updateClip.isPending;

  const handleFilePick = (file: File | undefined) => {
    if (!file) return;
    setImageFile(file);
    if (!title.trim()) {
      setTitle(file.name.replace(/\.[^/.]+$/, ""));
    }
    const objUrl = URL.createObjectURL(file);
    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return objUrl;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    try {
      if (editingClip) {
        await updateClip.mutateAsync({
          id: editingClip.id,
          title: title.trim() || editingClip.title,
          url: kind === "url" ? url.trim() || null : editingClip.url,
          short_description: shortDescription.trim() || null,
          notes: notes.trim() || null,
          folder_id: folderId || null,
          kanban_status: toClipKanbanStatus(vaultState),
        });
      } else {
        if (kind === "url" && !url.trim()) {
          setErrorMsg("URL is required");
          return;
        }
        if (kind === "image" && !imageFile) {
          setErrorMsg("Please select an image file");
          return;
        }
        await createClip.mutateAsync({
          kind,
          url: kind === "url" ? url.trim() : null,
          title: title.trim() || undefined,
          short_description: shortDescription.trim() || null,
          notes: notes.trim() || null,
          folder_id: folderId || null,
          kanban_status: toClipKanbanStatus(vaultState),
          imageFile,
        });
      }
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to save clip");
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md liquid-lens-raised rounded-2xl border border-border-strong shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <h3 className="text-sm font-semibold text-foreground">
            {editingClip ? t.clips.modal.editTitle : t.clips.modal.createTitle}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-muted-foreground hover:text-foreground cursor-pointer"
            aria-label={t.common.close}
          >
            <X className="size-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs overflow-y-auto">
          {!editingClip && (
            <div className="grid grid-cols-2 p-1 rounded-xl bg-surface-sunken border border-border">
              <button
                type="button"
                onClick={() => setKind("url")}
                className={`flex items-center justify-center gap-1.5 py-2 rounded-lg font-medium transition-colors cursor-pointer ${
                  kind === "url"
                    ? "bg-surface-raised text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <LinkIcon className="size-3.5 text-primary" />
                <span>{t.clips.modal.kindUrl}</span>
              </button>
              <button
                type="button"
                onClick={() => setKind("image")}
                className={`flex items-center justify-center gap-1.5 py-2 rounded-lg font-medium transition-colors cursor-pointer ${
                  kind === "image"
                    ? "bg-surface-raised text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <ImageIcon className="size-3.5 text-primary" />
                <span>{t.clips.modal.kindImage}</span>
              </button>
            </div>
          )}

          {kind === "url" ? (
            <div className="space-y-1">
              <label className="text-2xs font-mono text-muted-foreground uppercase">
                {t.clips.modal.urlLabel} *
              </label>
              <input
                ref={firstInputRef}
                type="url"
                required
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder={t.clips.modal.urlPlaceholder}
                className="w-full px-3 py-2 rounded-xl bg-surface border border-border text-foreground font-mono outline-none focus:border-primary/60"
              />
            </div>
          ) : (
            !editingClip && (
              <div className="space-y-1.5">
                <label className="text-2xs font-mono text-muted-foreground uppercase">
                  {t.clips.modal.imageLabel} *
                </label>
                <label className="flex flex-col items-center justify-center gap-2 p-5 rounded-xl border border-dashed border-border-strong bg-surface/60 hover:bg-surface cursor-pointer transition-colors text-center">
                  {previewUrl ? (
                    <img
                      src={previewUrl}
                      alt="Selected preview"
                      className="max-h-40 rounded-lg object-contain"
                    />
                  ) : (
                    <>
                      <Upload className="size-5 text-primary" />
                      <span className="text-xs text-foreground font-medium">
                        {t.clips.modal.imageLabel}
                      </span>
                      <span className="text-2xs text-muted-foreground">
                        {t.clips.modal.imageHint}
                      </span>
                    </>
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleFilePick(e.target.files?.[0])}
                    className="hidden"
                  />
                </label>
              </div>
            )
          )}

          <div className="space-y-1">
            <label className="text-2xs font-mono text-muted-foreground uppercase">
              {t.clips.modal.titleLabel}
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t.clips.modal.titlePlaceholder}
              className="w-full px-3 py-2 rounded-xl bg-surface border border-border text-foreground outline-none focus:border-primary/60"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-2xs font-mono text-muted-foreground uppercase">
                {t.clips.modal.folderLabel}
              </label>
              <select
                value={folderId}
                onChange={(e) => setFolderId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-surface border border-border text-foreground outline-none focus:border-primary"
              >
                <option value="">{t.clips.unfiled}</option>
                {folders.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-2xs font-mono text-muted-foreground uppercase">
                {t.clips.modal.statusLabel}
              </label>
              <select
                value={vaultState}
                onChange={(e) => setVaultState(e.target.value as ClipVaultState)}
                className="w-full px-3 py-2 rounded-xl bg-surface border border-border text-foreground outline-none focus:border-primary"
              >
                <option value="inbox">{t.clips.states.inbox}</option>
                <option value="vault">{t.clips.states.vault}</option>
                <option value="archived">{t.clips.states.archived}</option>
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-2xs font-mono text-muted-foreground uppercase">
              {t.clips.modal.shortDescLabel}
            </label>
            <input
              type="text"
              value={shortDescription}
              onChange={(e) => setShortDescription(e.target.value)}
              placeholder={t.clips.modal.shortDescPlaceholder}
              className="w-full px-3 py-2 rounded-xl bg-surface border border-border text-foreground outline-none focus:border-primary/60"
            />
          </div>

          <div className="space-y-1">
            <label className="text-2xs font-mono text-muted-foreground uppercase">
              {t.clips.modal.notesLabel}
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t.clips.modal.notesPlaceholder}
              className="w-full px-3 py-2 rounded-xl bg-surface border border-border text-foreground outline-none focus:border-primary/60 resize-none"
            />
          </div>

          {errorMsg && (
            <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-700 dark:text-rose-300">
              {errorMsg}
            </div>
          )}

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
              disabled={isPending}
              className="px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-primary-foreground font-semibold inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
            >
              {isPending && <Loader2 className="size-3.5 animate-spin" />}
              <span>{t.common.save}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
