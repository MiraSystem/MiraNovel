import { DiffWord } from "../../types/snapshot";

export interface DiffRun {
  type: "added" | "removed" | "unchanged";
  text: string;
}

const typeOf = (w: DiffWord): DiffRun["type"] =>
  w.type === "added" || w.type === "removed" ? w.type : "unchanged";

/**
 * Fasst aufeinanderfolgende Tokens gleichen Typs zusammen. Reine Leerzeichen zwischen
 * zwei gleichartigen Änderungen werden mitgenommen, damit nicht vor jedem Wort ein
 * eigenes "+" oder "-" steht.
 */
export function groupDiffRuns(words: DiffWord[]): DiffRun[] {
  const runs: DiffRun[] = [];
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    let type = typeOf(w);
    const isSpace = /^\s+$/.test(w.value);
    const prev = runs[runs.length - 1];
    const next = words[i + 1];
    if (isSpace && prev && prev.type !== "unchanged" && next && typeOf(next) === prev.type) {
      type = prev.type;
    }
    if (prev && prev.type === type) prev.text += w.value;
    else runs.push({ type, text: w.value });
  }
  return runs;
}

/** Zählt Wörter pro Typ, ohne reine Leerzeichen-Tokens. */
export function countDiffWords(words: DiffWord[]) {
  let added = 0;
  let removed = 0;
  let unchanged = 0;
  for (const w of words) {
    if (/^\s+$/.test(w.value)) continue;
    const type = typeOf(w);
    if (type === "added") added++;
    else if (type === "removed") removed++;
    else unchanged++;
  }
  return { added, removed, unchanged };
}
