import type { JSONContent } from "@tiptap/core";
import type { Editor } from "@tiptap/react";
import { DOMSerializer } from "@tiptap/pm/model";

/**
 * Zentrale Referenz auf den zuletzt fokussierten TipTap-Editor.
 * Menueaktionen (Undo/Redo/Zwischenablage) laufen ueber die echten
 * Editor-Befehle statt ueber das veraltete document.execCommand.
 */
let activeEditor: Editor | null = null;

export const setActiveEditor = (editor: Editor): void => {
  activeEditor = editor;
};

export const clearActiveEditor = (editor: Editor): void => {
  if (activeEditor === editor) activeEditor = null;
};

export const getActiveEditor = (): Editor | null => {
  if (!activeEditor || activeEditor.isDestroyed) return null;
  return activeEditor;
};

const getSelectedText = (editor: Editor): string => {
  const { from, to } = editor.state.selection;
  if (from === to) return "";
  return editor.state.doc.textBetween(from, to, "\n", "\n");
};

const getSelectedHtml = (editor: Editor): string => {
  try {
    const slice = editor.state.selection.content();
    const div = document.createElement("div");
    const fragment = DOMSerializer.fromSchema(editor.schema).serializeFragment(slice.content);
    div.appendChild(fragment);
    return div.innerHTML;
  } catch {
    return "";
  }
};

/** Mehrzeiliger Text wird als Absaetze eingefuegt (falls nur reiner Text vorliegt). */
const textToParagraphs = (text: string): JSONContent[] =>
  text.split(/\r?\n/).map((line) => ({
    type: "paragraph",
    content: line.length > 0 ? [{ type: "text", text: line }] : [],
  }));

export const editorCommands = {
  undo(): boolean {
    const editor = getActiveEditor();
    if (!editor) return false;
    return editor.chain().focus().undo().run();
  },

  redo(): boolean {
    const editor = getActiveEditor();
    if (!editor) return false;
    return editor.chain().focus().redo().run();
  },

  async copy(preserveFormatting: boolean = true): Promise<boolean> {
    const editor = getActiveEditor();
    if (!editor) return false;
    const text = getSelectedText(editor);
    if (!text) return false;

    const html = preserveFormatting ? getSelectedHtml(editor) : "";

    try {
      if (html && typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
        const textBlob = new Blob([text], { type: "text/plain" });
        const htmlBlob = new Blob([html], { type: "text/html" });
        await navigator.clipboard.write([
          new ClipboardItem({
            "text/plain": textBlob,
            "text/html": htmlBlob,
          }),
        ]);
        return true;
      }
    } catch {
      // Fallback auf writeText
    }

    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      return false;
    }
  },

  async cut(): Promise<boolean> {
    const editor = getActiveEditor();
    if (!editor) return false;

    const { from, to } = editor.state.selection;
    if (from === to) return false;

    const text = getSelectedText(editor);
    if (!text) return false;

    const html = getSelectedHtml(editor);

    let writeSuccess = false;
    try {
      if (html && typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
        const textBlob = new Blob([text], { type: "text/plain" });
        const htmlBlob = new Blob([html], { type: "text/html" });
        await navigator.clipboard.write([
          new ClipboardItem({
            "text/plain": textBlob,
            "text/html": htmlBlob,
          }),
        ]);
        writeSuccess = true;
      }
    } catch {
      writeSuccess = false;
    }

    if (!writeSuccess) {
      try {
        await navigator.clipboard.writeText(text);
        writeSuccess = true;
      } catch {
        writeSuccess = false;
      }
    }

    if (!writeSuccess) return false;

    // Sicherheitsprüfung: Wurde der Editor inzwischen geschlossen oder hat sich
    // die Auswahl während des asynchronen Zwischenablagen-Schreibvorgangs verändert?
    if (editor.isDestroyed) return false;
    const currentSel = editor.state.selection;
    if (currentSel.from !== from || currentSel.to !== to) {
      return false;
    }

    editor.chain().focus().deleteSelection().run();
    return true;
  },

  async paste(preserveFormatting: boolean = true): Promise<boolean> {
    const editor = getActiveEditor();
    if (!editor || editor.isDestroyed) return false;

    // 1. Wenn formatierte Inhalte erlaubt sind, versuchen text/html zu lesen
    if (preserveFormatting && navigator.clipboard?.read) {
      try {
        const items = await navigator.clipboard.read();
        for (const item of items) {
          if (item.types.includes("text/html")) {
            const blob = await item.getType("text/html");
            const html = await blob.text();
            if (html && html.trim().length > 0) {
              return editor.chain().focus().insertContent(html).run();
            }
          }
        }
      } catch {
        // Fallback zu gewöhnlichem Text
      }
    }

    // 2. Fallback: Reinen Text als Absätze einfügen
    let text = "";
    try {
      text = await navigator.clipboard.readText();
    } catch {
      return false;
    }
    if (!text) return false;

    editor.chain().focus().insertContent(textToParagraphs(text)).run();
    return true;
  },
};
