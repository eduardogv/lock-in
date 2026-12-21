export function extractHost(url: string | null | undefined): string {
  if (!url) return "";
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

export function detectFirstUrl(text: string | null | undefined): string | null {
  if (!text) return null;
  const match = text.match(/https?:\/\/[^\s)]+/);
  return match ? match[0] : null;
}

export function isValidHttpUrl(input: string): boolean {
  try {
    const parsed = new URL(input.trim());
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function sanitizeExternalUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url.trim());
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function openExternalUrl(url: string | null | undefined): boolean {
  const safeUrl = sanitizeExternalUrl(url);
  if (!safeUrl || typeof document === "undefined") return false;

  const anchor = document.createElement("a");
  anchor.href = safeUrl;
  anchor.target = "_blank";
  anchor.rel = "noopener noreferrer";
  anchor.style.display = "none";
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  return true;
}

export function toLocalDateIso(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function addDaysLocalIso(baseDate: Date, days: number): string {
  const next = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate() + days);
  return toLocalDateIso(next);
}

export function buildLinkedTaskMap<
  T extends { source_clip_id: string | null; status: string; parent_id?: string | null }
>(tasks: T[]): Map<string, T> {
  const map = new Map<string, T>();
  for (const task of tasks) {
    if (!task.source_clip_id || task.parent_id) continue;
    const existing = map.get(task.source_clip_id);
    // Prefer an open task over a completed one if multiple exist
    if (!existing || (existing.status === "done" && task.status !== "done")) {
      map.set(task.source_clip_id, task);
    }
  }
  return map;
}

export function resolveTaskFolderId(
  task: { source_clip_id: string | null; tags: string[] },
  clipFolderById: Map<string, string | null>,
  folderIdByLowerName: Map<string, string>
): string | null {
  if (task.source_clip_id) {
    const clipFolder = clipFolderById.get(task.source_clip_id);
    if (clipFolder) return clipFolder;
  }
  for (const rawTag of task.tags || []) {
    const matched = folderIdByLowerName.get(rawTag.trim().toLowerCase());
    if (matched) return matched;
  }
  return null;
}

export function getAdjacentItemId(
  orderedIds: readonly string[],
  currentId: string | null | undefined,
  direction: "next" | "prev"
): string | null {
  if (orderedIds.length === 0) return null;
  if (!currentId) {
    return direction === "next" ? orderedIds[0] : orderedIds[orderedIds.length - 1];
  }
  const currentIndex = orderedIds.indexOf(currentId);
  if (currentIndex === -1) {
    return direction === "next" ? orderedIds[0] : orderedIds[orderedIds.length - 1];
  }
  const nextIndex =
    direction === "next"
      ? Math.min(orderedIds.length - 1, currentIndex + 1)
      : Math.max(0, currentIndex - 1);
  return orderedIds[nextIndex];
}

export type ClipVaultState = "inbox" | "vault" | "archived";

export function getClipVaultState(
  status: "inbox" | "reading" | "active_projects" | "archive" | null | undefined
): ClipVaultState {
  if (status === "inbox") return "inbox";
  if (status === "archive") return "archived";
  return "vault";
}

export function toClipKanbanStatus(state: ClipVaultState): "inbox" | "reading" | "archive" {
  if (state === "inbox") return "inbox";
  if (state === "archived") return "archive";
  return "reading";
}

export function buildClipToTaskPayload(clip: {
  id: string;
  title: string;
  url: string | null;
  short_description: string | null;
  notes: string | null;
  storage_path: string | null;
  og_image_url: string | null;
}) {
  const parts: string[] = [];
  if (clip.url) parts.push(clip.url);
  if (clip.short_description?.trim()) parts.push(clip.short_description.trim());
  if (clip.notes?.trim()) parts.push(clip.notes.trim());

  return {
    title: clip.title,
    description: parts.join("\n\n") || null,
    status: "todo" as const,
    priority: "none" as const,
    source_clip_id: clip.id,
    image_storage_path: clip.storage_path || null,
    image_url: clip.og_image_url || null,
    tags: [] as string[],
  };
}
