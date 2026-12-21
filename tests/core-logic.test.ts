import { describe, it, expect } from "vitest";
import {
  extractHost,
  detectFirstUrl,
  isValidHttpUrl,
  sanitizeExternalUrl,
  toLocalDateIso,
  addDaysLocalIso,
  buildClipToTaskPayload,
  buildLinkedTaskMap,
  resolveTaskFolderId,
  getAdjacentItemId,
  getClipVaultState,
  toClipKanbanStatus,
} from "../src/lib/utils";
import { getMondayWeekDays, getMonthGrid42 } from "../src/lib/calendarUtils";
import {
  THEMES,
  DEFAULT_THEME_ID,
  isValidThemeId,
  getThemeDefinition,
  buildThemeFaviconDataUri,
} from "../src/lib/themes";
import { translations } from "../src/i18n/translations";

describe("Core utilities", () => {
  it("extracts clean hostnames from URLs", () => {
    expect(extractHost("https://www.example.com/path?a=1")).toBe("example.com");
    expect(extractHost("https://docs.supabase.io/guides")).toBe("docs.supabase.io");
    expect(extractHost("not-a-url")).toBe("");
    expect(extractHost(null)).toBe("");
  });

  it("detects first URL in task descriptions", () => {
    expect(detectFirstUrl("Check https://github.com/vercel/vite today")).toBe(
      "https://github.com/vercel/vite"
    );
    expect(detectFirstUrl("Plain text without links")).toBeNull();
  });

  it("validates HTTP/HTTPS URLs", () => {
    expect(isValidHttpUrl("https://lockin.app")).toBe(true);
    expect(isValidHttpUrl("http://localhost:5173")).toBe(true);
    expect(isValidHttpUrl("ftp://example.com")).toBe(false);
    expect(isValidHttpUrl("buy groceries")).toBe(false);
  });

  it("sanitizes external URLs to allow only http and https protocols", () => {
    expect(sanitizeExternalUrl("https://youtube.com/watch?v=1")).toBe("https://youtube.com/watch?v=1");
    expect(sanitizeExternalUrl("  http://localhost:5173/test  ")).toBe("http://localhost:5173/test");
    expect(sanitizeExternalUrl("javascript:alert(1)")).toBeNull();
    expect(sanitizeExternalUrl("data:text/html,hi")).toBeNull();
    expect(sanitizeExternalUrl("ftp://example.com")).toBeNull();
    expect(sanitizeExternalUrl(null)).toBeNull();
  });

  it("maps a clip to a task preserving URL, description, notes, and image", () => {
    const payload = buildClipToTaskPayload({
      id: "clip-1",
      title: "Read paper",
      url: "https://arxiv.org/abs/1234",
      short_description: "Summary here",
      notes: "Important section 3",
      storage_path: "user-1/clips/img.png",
      og_image_url: null,
    });

    expect(payload.title).toBe("Read paper");
    expect(payload.source_clip_id).toBe("clip-1");
    expect(payload.image_storage_path).toBe("user-1/clips/img.png");
    expect(payload.description).toContain("https://arxiv.org/abs/1234");
    expect(payload.description).toContain("Summary here");
    expect(payload.description).toContain("Important section 3");
  });

  it("maps clips to linked root tasks and prefers open tasks over done tasks", () => {
    const map = buildLinkedTaskMap([
      { id: "t1", source_clip_id: "clip-a", status: "done", parent_id: null },
      { id: "t2", source_clip_id: "clip-a", status: "todo", parent_id: null },
      { id: "t3", source_clip_id: "clip-b", status: "done", parent_id: null },
      { id: "t4", source_clip_id: "clip-c", status: "todo", parent_id: "t2" },
    ]);

    expect(map.get("clip-a")?.id).toBe("t2");
    expect(map.get("clip-b")?.id).toBe("t3");
    expect(map.has("clip-c")).toBe(false);
  });

  it("resolves task folder from source_clip_id or matching tag name", () => {
    const clipFolderById = new Map<string, string | null>([
      ["clip-1", "folder-crypto"],
      ["clip-2", null],
    ]);
    const folderIdByLowerName = new Map<string, string>([
      ["crypto", "folder-crypto"],
      ["gym", "folder-gym"],
      ["ai", "folder-ai"],
    ]);

    expect(
      resolveTaskFolderId({ source_clip_id: "clip-1", tags: [] }, clipFolderById, folderIdByLowerName)
    ).toBe("folder-crypto");
    expect(
      resolveTaskFolderId({ source_clip_id: null, tags: ["AI"] }, clipFolderById, folderIdByLowerName)
    ).toBe("folder-ai");
    expect(
      resolveTaskFolderId({ source_clip_id: "clip-2", tags: ["other"] }, clipFolderById, folderIdByLowerName)
    ).toBeNull();
  });

  it("computes adjacent item IDs for keyboard list navigation with clamping", () => {
    expect(getAdjacentItemId([], null, "next")).toBeNull();
    expect(getAdjacentItemId(["a", "b", "c"], null, "next")).toBe("a");
    expect(getAdjacentItemId(["a", "b", "c"], null, "prev")).toBe("c");
    expect(getAdjacentItemId(["a", "b", "c"], "missing", "next")).toBe("a");
    expect(getAdjacentItemId(["a", "b", "c"], "missing", "prev")).toBe("c");
    expect(getAdjacentItemId(["a", "b", "c"], "a", "next")).toBe("b");
    expect(getAdjacentItemId(["a", "b", "c"], "b", "next")).toBe("c");
    expect(getAdjacentItemId(["a", "b", "c"], "c", "next")).toBe("c");
    expect(getAdjacentItemId(["a", "b", "c"], "c", "prev")).toBe("b");
    expect(getAdjacentItemId(["a", "b", "c"], "a", "prev")).toBe("a");
  });

  it("maps legacy kanban_status values to 3-state Vault model and back", () => {
    expect(getClipVaultState("inbox")).toBe("inbox");
    expect(getClipVaultState("reading")).toBe("vault");
    expect(getClipVaultState("active_projects")).toBe("vault");
    expect(getClipVaultState("archive")).toBe("archived");
    expect(getClipVaultState(null)).toBe("vault");
    expect(getClipVaultState(undefined)).toBe("vault");

    expect(toClipKanbanStatus("inbox")).toBe("inbox");
    expect(toClipKanbanStatus("vault")).toBe("reading");
    expect(toClipKanbanStatus("archived")).toBe("archive");
  });

  it("computes relative local ISO dates across month and year boundaries", () => {
    expect(addDaysLocalIso(new Date(2026, 11, 20), 0)).toBe("2026-12-20");
    expect(addDaysLocalIso(new Date(2026, 11, 20), 1)).toBe("2026-12-21");
    expect(addDaysLocalIso(new Date(2026, 11, 31), 1)).toBe("2027-01-01");
    expect(addDaysLocalIso(new Date(2026, 1, 28), 1)).toBe("2026-03-01");
  });
});

describe("Calendar math", () => {
  it("builds a Monday-first 7-day week", () => {
    // 2026-11-30 is a Monday
    const anchor = new Date(2026, 10, 30);
    const days = getMondayWeekDays(anchor);
    expect(days).toHaveLength(7);
    expect(days[0].getDay()).toBe(1); // Monday
    expect(days[6].getDay()).toBe(0); // Sunday
    expect(toLocalDateIso(days[0])).toBe("2026-11-30");
    expect(toLocalDateIso(days[6])).toBe("2026-12-06");
  });

  it("builds a 42-cell month grid starting on Monday", () => {
    const anchor = new Date(2026, 10, 15);
    const cells = getMonthGrid42(anchor, "2026-11-30", "2026-11-30");
    expect(cells).toHaveLength(42);
    expect(cells[0].date.getDay()).toBe(1);
    expect(cells.some((c) => c.isToday && c.iso === "2026-11-30")).toBe(true);
  });
});

describe("i18n parity", () => {
  function collectKeys(obj: Record<string, unknown>, prefix = ""): string[] {
    const keys: string[] = [];
    for (const [k, v] of Object.entries(obj)) {
      const next = prefix ? `${prefix}.${k}` : k;
      if (v && typeof v === "object" && !Array.isArray(v)) {
        keys.push(...collectKeys(v as Record<string, unknown>, next));
      } else {
        keys.push(next);
      }
    }
    return keys.sort();
  }

  it("has matching translation keys between en and es", () => {
    const enKeys = collectKeys(translations.en as unknown as Record<string, unknown>);
    const esKeys = collectKeys(translations.es as unknown as Record<string, unknown>);
    expect(esKeys).toEqual(enKeys);
  });
});

describe("Theme registry", () => {
  it("exposes all 6 themes with valid definitions and default theme", () => {
    expect(THEMES).toHaveLength(6);
    expect(DEFAULT_THEME_ID).toBe("obsidian-violet");
    expect(isValidThemeId("obsidian-violet")).toBe(true);
    expect(isValidThemeId("warm-alabaster")).toBe(true);
    expect(isValidThemeId("frost-porcelain")).toBe(true);
    expect(isValidThemeId("midnight-carbon")).toBe(true);
    expect(isValidThemeId("solar-cobalt")).toBe(true);
    expect(isValidThemeId("twilight-indigo")).toBe(true);
    expect(isValidThemeId("smoked-espresso")).toBe(false);
    expect(isValidThemeId("unknown-theme")).toBe(false);
    expect(getThemeDefinition("warm-alabaster").mode).toBe("light");
    expect(getThemeDefinition("frost-porcelain").mode).toBe("light");
    expect(getThemeDefinition("solar-cobalt").mode).toBe("dark");
    const favicon = buildThemeFaviconDataUri(getThemeDefinition("solar-cobalt"));
    expect(favicon.startsWith("data:image/svg+xml,")).toBe(true);
    expect(decodeURIComponent(favicon)).toContain("#5b8def");
    expect(decodeURIComponent(favicon)).toContain('r="56"');
  });

  it("has localized labels in both en and es for every registered theme", () => {
    for (const item of THEMES) {
      expect(translations.en.settings.themes[item.id]).toBeTruthy();
      expect(translations.es.settings.themes[item.id]).toBeTruthy();
    }
  });
});
