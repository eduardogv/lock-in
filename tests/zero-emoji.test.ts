import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(__dirname, "..");
const TARGET_DIRS = ["src", "supabase", "tests"];
const TARGET_FILES = ["index.html", "README.md"];

// Matches Unicode emoji / pictographic codepoints while ignoring normal ASCII & punctuation
const EMOJI_REGEX = /\p{Extended_Pictographic}/u;

function collectFiles(dir: string, out: string[] = []): string[] {
  if (!fs.existsSync(dir)) return out;
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectFiles(full, out);
    } else if (entry.isFile()) {
      out.push(full);
    }
  }
  return out;
}

describe("Zero Emoji Invariant", () => {
  it("contains zero emojis across all source, SQL, docs, and test files", () => {
    const files: string[] = [];
    for (const dir of TARGET_DIRS) {
      collectFiles(path.join(ROOT, dir), files);
    }
    for (const file of TARGET_FILES) {
      const full = path.join(ROOT, file);
      if (fs.existsSync(full)) files.push(full);
    }

    const violations: { file: string; match: string }[] = [];

    for (const filePath of files) {
      const content = fs.readFileSync(filePath, "utf8");
      const m = content.match(EMOJI_REGEX);
      if (m) {
        violations.push({
          file: path.relative(ROOT, filePath),
          match: m[0],
        });
      }
    }

    expect(violations).toEqual([]);
  });
});
