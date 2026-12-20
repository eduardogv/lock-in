import { useEffect } from "react";
import { getAdjacentItemId } from "../lib/utils";

interface UseListKeyboardNavigationOptions {
  orderedIds: readonly string[];
  selectedId: string | null | undefined;
  onSelect: (id: string) => void;
  enabled: boolean;
  rowAttr: string;
}

function isEditableElement(el: EventTarget | null): boolean {
  if (!(el instanceof HTMLElement)) return false;
  const tag = el.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  return el.isContentEditable;
}

export function useListKeyboardNavigation({
  orderedIds,
  selectedId,
  onSelect,
  enabled,
  rowAttr,
}: UseListKeyboardNavigationOptions): void {
  useEffect(() => {
    if (!enabled || orderedIds.length === 0) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
      if (isEditableElement(e.target) || isEditableElement(document.activeElement)) return;
      if (document.querySelector('[role="dialog"][aria-modal="true"]')) return;

      let direction: "next" | "prev" | null = null;
      if (e.key === "ArrowDown" || e.key === "j") {
        direction = "next";
      } else if (e.key === "ArrowUp" || e.key === "k") {
        direction = "prev";
      }
      if (!direction) return;

      e.preventDefault();
      const targetId = getAdjacentItemId(orderedIds, selectedId, direction);
      if (!targetId || targetId === selectedId) return;

      onSelect(targetId);

      requestAnimationFrame(() => {
        const escaped =
          typeof CSS !== "undefined" && typeof CSS.escape === "function"
            ? CSS.escape(targetId)
            : targetId.replace(/"/g, '\\"');
        const rowEl = document.querySelector(`[${rowAttr}="${escaped}"]`);
        if (rowEl instanceof HTMLElement) {
          rowEl.scrollIntoView({ block: "nearest" });
        }
      });
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [orderedIds, selectedId, onSelect, enabled, rowAttr]);
}
