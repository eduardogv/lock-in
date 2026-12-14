import React, { useState, useRef, useEffect } from "react";
import { Plus, X, Hash } from "lucide-react";

interface TagComboboxProps {
  availableTags: string[];
  selectedTags: string[];
  onAddTag: (tag: string) => void;
  onRemoveTag?: (tag: string) => void;
  placeholder?: string;
  createLabel?: string;
  autoFocus?: boolean;
  hideBadges?: boolean;
  className?: string;
}

export const TagCombobox: React.FC<TagComboboxProps> = ({
  availableTags,
  selectedTags,
  onAddTag,
  onRemoveTag,
  placeholder = "tag...",
  createLabel = "Create",
  autoFocus = false,
  hideBadges = false,
  className = "",
}) => {
  const [inputValue, setInputValue] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (autoFocus) {
      setTimeout(() => {
        inputRef.current?.focus();
        setIsOpen(true);
      }, 20);
    }
  }, [autoFocus]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const normalizedQuery = inputValue.trim().toLowerCase();
  const suggestions = availableTags.filter(
    (tag) =>
      !selectedTags.includes(tag) &&
      (!normalizedQuery || tag.toLowerCase().includes(normalizedQuery))
  );

  const canCreateNew =
    normalizedQuery.length > 0 &&
    !selectedTags.includes(normalizedQuery) &&
    !availableTags.some((t) => t.toLowerCase() === normalizedQuery);

  const totalOptions = suggestions.length + (canCreateNew ? 1 : 0);

  const handleSelect = (tag: string) => {
    const cleaned = tag.trim().toLowerCase();
    if (!cleaned || selectedTags.includes(cleaned)) return;
    onAddTag(cleaned);
    setInputValue("");
    setHighlightedIndex(0);
    setIsOpen(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setIsOpen(true);
      if (totalOptions > 0) {
        setHighlightedIndex((prev) => (prev + 1) % totalOptions);
      }
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (totalOptions > 0) {
        setHighlightedIndex((prev) => (prev - 1 + totalOptions) % totalOptions);
      }
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (isOpen && suggestions[highlightedIndex]) {
        handleSelect(suggestions[highlightedIndex]);
      } else if (normalizedQuery) {
        handleSelect(normalizedQuery);
      }
    } else if (e.key === "Escape") {
      setIsOpen(false);
    }
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      {!hideBadges && selectedTags.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-2">
          {selectedTags.map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-surface border border-border text-2xs font-mono text-muted-foreground"
            >
              #{tag}
              {onRemoveTag && (
                <button
                  type="button"
                  onClick={() => onRemoveTag(tag)}
                  className="hover:text-foreground cursor-pointer"
                >
                  <X className="size-2.5" />
                </button>
              )}
            </span>
          ))}
        </div>
      )}

      <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-surface border border-border focus-within:border-primary/60">
        <Hash className="size-3 text-muted-foreground shrink-0" />
        <input
          ref={inputRef}
          type="text"
          value={inputValue}
          onFocus={() => setIsOpen(true)}
          onChange={(e) => {
            setInputValue(e.target.value);
            setIsOpen(true);
            setHighlightedIndex(0);
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className="w-full bg-transparent text-xs text-foreground placeholder:text-subtle-foreground outline-none"
        />
      </div>

      {isOpen && totalOptions > 0 && (
        <div className="absolute left-0 right-0 top-full mt-1 max-h-44 overflow-y-auto rounded-xl border border-border-strong bg-surface-raised shadow-xl p-1 z-50">
          {suggestions.map((tag, idx) => (
            <button
              key={tag}
              type="button"
              onClick={() => handleSelect(tag)}
              className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs text-left cursor-pointer ${
                idx === highlightedIndex
                  ? "bg-primary/20 text-foreground"
                  : "text-muted-foreground hover:bg-foreground/[0.06] hover:text-foreground"
              }`}
            >
              <Hash className="size-3 text-primary" />
              <span>{tag}</span>
            </button>
          ))}

          {canCreateNew && (
            <button
              type="button"
              onClick={() => handleSelect(normalizedQuery)}
              className={`w-full flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs text-left cursor-pointer ${
                highlightedIndex === suggestions.length
                  ? "bg-primary/20 text-primary"
                  : "text-primary hover:bg-foreground/[0.06]"
              }`}
            >
              <Plus className="size-3" />
              <span>
                {createLabel} &ldquo;{normalizedQuery}&rdquo;
              </span>
            </button>
          )}
        </div>
      )}
    </div>
  );
};
