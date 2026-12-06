import React, { useState, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { useEditor, EditorContent, Editor } from "@tiptap/react";
import { EditorState, TextSelection } from "@tiptap/pm/state";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import Typography from "@tiptap/extension-typography";
import CharacterCount from "@tiptap/extension-character-count";
import TextAlign from "@tiptap/extension-text-align";
import { EditorToolbar } from "./EditorToolbar";
import { AppSettings } from "../types/settings";
import { SmartQuotesExtension } from "../editor/extensions/smartQuotes";
import { StyleAnalysisExtension } from "../editor/extensions/styleAnalysis";
import { FocusDimmingExtension } from "../editor/extensions/focusDimming";
import { CriticMarkupExtension } from "../editor/extensions/criticMarkup";
import { SpellCheckExtension } from "../editor/extensions/spellingDecorations";
import { EntityHighlightExtension } from "../editor/extensions/entityHighlight";
import { EntityHoverCard } from "./editor/EntityHoverCard";
import { EntityContextMenu } from "./editor/EntityContextMenu";
import { useEntityHover } from "../hooks/useEntityHover";
import { useEntityContextMenu } from "../hooks/useEntityContextMenu";
import type { CodexEntry } from "../types/codex";
import { getFontFamilyWithFallback } from "../utils/fontUtils";
import { normalizeContentToHtml } from "../utils/plainText";
import { clearActiveEditor, setActiveEditor } from "../editor/editorRegistry";
import { AiAssistantModal } from "./ai/AiAssistantModal";
import { isAiConfigured } from "../services/aiService";

interface DocumentViewMemory {
  from: number;
  to: number;
  scrollTop: number;
}

/**
 * Cursor- und Scrollposition je Dokument. Liegt außerhalb der Komponente,
 * damit sie beim Dokumentwechsel zuverlässig erhalten bleibt.
 */
const documentViewMemory = new Map<string, DocumentViewMemory>();

function generateCodexId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `01CX${crypto.randomUUID().replace(/-/g, "").substring(0, 12).toUpperCase()}`;
  }
  return `01CX${Date.now().toString(36).toUpperCase()}${Math.random()
    .toString(36)
    .substring(2, 8)
    .toUpperCase()}`;
}

interface TipTapEditorProps {
  initialContent: string;
  /** Kennung des bearbeiteten Dokuments - stößt den Content-Reset nur bei echtem Dokumentwechsel an. */
  documentId?: string;
  onChange: (htmlOrText: string, words: number, chars: number) => void;
  isCompositionMode: boolean;
  onToggleComposition: () => void;
  isTypewriterMode: boolean;
  onToggleTypewriter: () => void;
  title: string;
  settings?: AppSettings;
  codexEntries?: CodexEntry[];
  onSaveCodex?: (entry: CodexEntry) => void | Promise<void>;
  onOpenEntity?: (entry: CodexEntry) => void;
  onLookupDictionary?: (word: string) => void;
  splitMode?: "none" | "vertical" | "horizontal";
  onChangeSplitMode?: (mode: "none" | "vertical" | "horizontal") => void;
  projectPath?: string | null;
}

export const TipTapEditor: React.FC<TipTapEditorProps> = ({
  initialContent,
  documentId,
  onChange,
  isCompositionMode,
  onToggleComposition,
  isTypewriterMode,
  onToggleTypewriter,
  title,
  settings,
  codexEntries = [],
  onSaveCodex,
  onOpenEntity,
  onLookupDictionary,
  splitMode,
  onChangeSplitMode,
  projectPath,
}) => {
  const { t, i18n } = useTranslation();
  const [fontFamily, setFontFamily] = useState(
    () => localStorage.getItem("miranovel_editor_font") || "Georgia"
  );
  const [isAiModalOpen, setIsAiModalOpen] = useState(false);
  const [aiSelection, setAiSelection] = useState("");
  const [aiContext, setAiContext] = useState("");
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const codexEntriesRef = useRef(codexEntries);
  codexEntriesRef.current = codexEntries;

  const entityHover = useEntityHover({
    containerRef: scrollContainerRef,
    enabled: settings?.entityHoverEnabled ?? true,
    getEntries: () => codexEntriesRef.current,
  });

  const handleAddEntity = async (kind: "character" | "location", name: string) => {
    if (!onSaveCodex) return;
    const trimmed = name.trim();
    if (!trimmed) return;

    const norm = trimmed.toLocaleLowerCase();
    const exists = codexEntriesRef.current.some(
      (entry) =>
        entry.name.trim().toLocaleLowerCase() === norm ||
        (entry.aliases ?? []).some((alias) => alias.trim().toLocaleLowerCase() === norm)
    );
    if (exists) return;

    const entry: CodexEntry = {
      id: generateCodexId(),
      category: kind,
      name: trimmed,
      aliases: [],
      tags: [],
      fields: {},
      body: "",
    };
    await onSaveCodex(entry);
  };

  const entityContextMenu = useEntityContextMenu({
    containerRef: scrollContainerRef,
    getEntries: () => codexEntriesRef.current,
    onAddEntity: onSaveCodex ? handleAddEntity : undefined,
    onOpenEntity,
    onLookupDictionary,
  });

  const typewriterRef = useRef(isTypewriterMode);
  useEffect(() => {
    typewriterRef.current = isTypewriterMode;
  }, [isTypewriterMode]);

  const placeholderRef = useRef(t("editor.placeholder", "Beginne hier deine Geschichte..."));

  // Zuletzt synchronisierte Dokumentkennung
  const lastDocumentIdRef = useRef<string | undefined>(documentId);

  // Verhindert Re-Synchronisation bei lokalen Tastatureingaben
  const isLocalUpdateRef = useRef(false);

  // Letzte Cursorposition im aktuellen Dokument
  const selectionMemoryRef = useRef({ from: 1, to: 1 });

  const handleFontChange = (font: string) => {
    setFontFamily(font);
    localStorage.setItem("miranovel_editor_font", font);
  };

  const handleOpenAiAssistant = () => {
    if (!editor) return;
    const { from, to } = editor.state.selection;
    const selected = from !== to ? editor.state.doc.textBetween(from, to, " ") : "";
    const docText = editor.state.doc.textBetween(Math.max(0, from - 800), from, " ");
    setAiSelection(selected);
    setAiContext(docText);
    setIsAiModalOpen(true);
  };

  const handleApplyAiResult = (resultText: string, replaceSelection: boolean) => {
    if (!editor) return;
    if (replaceSelection) {
      editor.chain().focus().deleteSelection().insertContent(resultText).run();
    } else {
      editor.chain().focus().insertContent(resultText).run();
    }
  };

  const handleTypewriterScroll = (currentEditor: Editor) => {
    if (!typewriterRef.current || !scrollContainerRef.current) return;
    try {
      const { from } = currentEditor.state.selection;
      const coords = currentEditor.view.coordsAtPos(from);
      if (!Number.isFinite(coords.top)) return;
      const container = scrollContainerRef.current;
      const containerRect = container.getBoundingClientRect();
      const targetY = containerRect.top + containerRect.height * 0.45;
      const diff = coords.top - targetY;
      if (Math.abs(diff) > 15) {
        container.scrollTop += diff;
      }
    } catch {
      // ignore
    }
  };

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
      }),
      Placeholder.configure({
        placeholder: () => placeholderRef.current,
      }),
      Typography.configure({
        openDoubleQuote: false,
        closeDoubleQuote: false,
        openSingleQuote: false,
        closeSingleQuote: false,
      }),
      CharacterCount,
      TextAlign.configure({
        types: ["heading", "paragraph", "blockquote"],
        alignments: ["left", "center", "right", "justify"],
      }),
      SmartQuotesExtension.configure({
        getSmartQuotes: () => settingsRef.current?.smartQuotes || "german",
      }),
      StyleAnalysisExtension.configure({
        getHighlightRepetitions: () => settingsRef.current?.highlightRepetitions ?? true,
        getHighlightFillerWords: () => settingsRef.current?.highlightFillerWords ?? true,
        getAuthorDictionary: () => settingsRef.current?.authorDictionary ?? [],
        getIgnoredWords: () => settingsRef.current?.ignoredWords ?? [],
        getLanguage: () => settingsRef.current?.manuscriptLanguage || "de",
        getRepetitionDistance: () => settingsRef.current?.repetitionDistance ?? 35,
        getCustomFillerWords: () => settingsRef.current?.customFillerWords ?? [],
      }),
      FocusDimmingExtension.configure({
        getFocusDimming: () => settingsRef.current?.focusDimming ?? false,
      }),
      CriticMarkupExtension.configure({ getCriticMarkup: () => true }),
      SpellCheckExtension.configure({
        getEnabled: () => settingsRef.current?.spellcheckEnabled ?? true,
        getLanguage: () => settingsRef.current?.manuscriptLanguage || "de-DE",
        getProjectPath: () => projectPath || null,
      }),
      EntityHighlightExtension.configure({
        getEntries: () => codexEntriesRef.current,
        getEnabled: () => settingsRef.current?.entityHoverEnabled ?? true,
      }),
    ],
    content: normalizeContentToHtml(initialContent),
    editorProps: {
      attributes: {
        spellcheck: "false",
        autoCapitalize: "off",
        autoComplete: "off",
        autoCorrect: "off",
        class:
          "prose prose-slate dark:prose-invert w-full max-w-[800px] focus:outline-hidden min-h-[500px] text-lg leading-relaxed py-4",
      },
    },
    onSelectionUpdate: ({ editor: ed }) => {
      selectionMemoryRef.current = { from: ed.state.selection.from, to: ed.state.selection.to };
      setActiveEditor(ed);
      handleTypewriterScroll(ed);
    },
    onFocus: ({ editor: ed }) => {
      setActiveEditor(ed);
    },
    onUpdate: ({ editor: ed }) => {
      isLocalUpdateRef.current = true;
      const html = ed.getHTML();
      const words = ed.storage.characterCount.words();
      const chars = ed.storage.characterCount.characters();
      onChange(html, words, chars);
      handleTypewriterScroll(ed);
    },
  });

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "j") {
        if (isAiConfigured(settings?.ai)) {
          e.preventDefault();
          handleOpenAiAssistant();
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [editor, settings]);

  // Umschalten des Typewriter-Modus
  useEffect(() => {
    if (editor && !editor.isDestroyed) handleTypewriterScroll(editor);
  }, [isTypewriterMode, editor]);

  // Placeholder-Text bei Sprachwechsel aktualisieren
  useEffect(() => {
    placeholderRef.current = t("editor.placeholder", "Beginne hier deine Geschichte...");
    if (editor && !editor.isDestroyed) {
      editor.view.dispatch(editor.state.tr.setMeta("settingsRefresh", Date.now()));
    }
  }, [i18n.language, editor, t]);

  // Re-run decorations when settings update
  useEffect(() => {
    if (editor && !editor.isDestroyed) {
      editor.view.dispatch(editor.state.tr.setMeta("settingsRefresh", Date.now()));
    }
  }, [
    editor,
    settings?.smartQuotes,
    settings?.highlightRepetitions,
    settings?.highlightFillerWords,
    settings?.repetitionDistance,
    settings?.customFillerWords,
    settings?.authorDictionary,
    settings?.ignoredWords,
    settings?.focusDimming,
    settings?.manuscriptLanguage,
  ]);

  // Codex-Namen neu markieren, wenn Einträge oder der Hover-Schalter wechseln.
  useEffect(() => {
    if (editor && !editor.isDestroyed) {
      editor.view.dispatch(editor.state.tr.setMeta("entityRefresh", Date.now()));
    }
  }, [editor, codexEntries, settings?.entityHoverEnabled]);

  // Mauszeiger/Scrollposition des Dokuments beim Verlassen merken
  useEffect(() => {
    if (!documentId) return;
    return () => {
      documentViewMemory.set(documentId, {
        ...selectionMemoryRef.current,
        scrollTop: scrollContainerRef.current?.scrollTop ?? 0,
      });
    };
  }, [documentId]);

  // Editor aus der zentralen Referenz nehmen, wenn er zerstört wird
  useEffect(() => {
    if (!editor) return;
    return () => clearActiveEditor(editor);
  }, [editor]);

  // Dokumentwechsel vs. externe Textänderung
  useEffect(() => {
    if (!editor || editor.isDestroyed) return;

    const documentChanged =
      documentId !== undefined && documentId !== lastDocumentIdRef.current;

    // Lokale Eingabe: keine Re-Synchronisation nötig
    if (!documentChanged) {
      if (isLocalUpdateRef.current) {
        isLocalUpdateRef.current = false;
        return;
      }

      const editorHtml = editor.getHTML();
      const targetHtml = normalizeContentToHtml(initialContent);
      if (editorHtml === targetHtml) return;

      // Externe Änderung (z. B. Snapshot-Wiederherstellung): Inhalt aktualisieren
      editor.commands.setContent(targetHtml, { emitUpdate: false });
      return;
    }

    // Echter Dokumentwechsel:
    // 1. Vorheriges Dokument im ViewMemory sichern
    if (lastDocumentIdRef.current) {
      documentViewMemory.set(lastDocumentIdRef.current, {
        ...selectionMemoryRef.current,
        scrollTop: scrollContainerRef.current?.scrollTop ?? 0,
      });
    }

    lastDocumentIdRef.current = documentId;
    isLocalUpdateRef.current = false;

    // 2. Inhalt setzen & sauberen isolierten Undo/Redo-Verlauf initialisieren
    const targetHtml = normalizeContentToHtml(initialContent);
    editor.commands.setContent(targetHtml, { emitUpdate: false });
    const { doc, plugins } = editor.state;
    const maxPos = Math.max(1, doc.content.size - 1);
    const clamp = (pos: number) => Math.max(1, Math.min(pos, maxPos));
    const memory = documentId ? documentViewMemory.get(documentId) : undefined;
    const from = clamp(memory?.from ?? 1);
    const to = clamp(memory?.to ?? from);
    let selection;
    try {
      selection = TextSelection.create(doc, Math.min(from, to), Math.max(from, to));
    } catch {
      selection = TextSelection.near(doc.resolve(Math.min(from, to)));
    }
    editor.view.updateState(EditorState.create({ doc, plugins, selection }));

    // 3. Scrollposition & Typewriter-Offset wiederherstellen
    const scrollTop = memory?.scrollTop;
    requestAnimationFrame(() => {
      if (editor.isDestroyed) return;
      if (scrollTop !== undefined && scrollContainerRef.current) {
        scrollContainerRef.current.scrollTop = scrollTop;
      }
      handleTypewriterScroll(editor);
    });
  }, [initialContent, documentId, editor]);

  return (
    <div className="flex flex-col h-full bg-white dark:bg-slate-900 overflow-hidden">
      {!isCompositionMode && (
        <EditorToolbar
          editor={editor}
          isCompositionMode={isCompositionMode}
          onToggleComposition={onToggleComposition}
          isTypewriterMode={isTypewriterMode}
          onToggleTypewriter={onToggleTypewriter}
          currentFont={fontFamily}
          onChangeFont={handleFontChange}
          splitMode={splitMode}
          onChangeSplitMode={onChangeSplitMode}
          settings={settings}
          onOpenAiAssistant={handleOpenAiAssistant}
        />
      )}

      <div
        ref={scrollContainerRef}
        className={`flex-1 overflow-y-auto py-6 transition-all duration-300 ${
          isCompositionMode
            ? "px-4 sm:px-8 flex flex-col items-center"
            : "px-6"
        } ${isTypewriterMode ? "pt-[40vh] pb-[45vh]" : ""}`}
        style={{ fontFamily: getFontFamilyWithFallback(fontFamily) }}
      >
        <div className={`w-full max-w-[850px] ${isCompositionMode ? "mx-auto" : ""}`}>
          <div className="mb-4">
            <h1
              style={{ fontFamily: getFontFamilyWithFallback(fontFamily) }}
              className="text-3xl font-bold text-slate-800 dark:text-slate-100 tracking-tight"
            >
              {title}
            </h1>
          </div>

          <EditorContent
            editor={editor}
            style={{ fontFamily: getFontFamilyWithFallback(fontFamily) }}
          />
        </div>
      </div>

      {/* KI-Assistent Dialog für Autoren */}
      <EntityContextMenu
        isOpen={entityContextMenu.isOpen}
        x={entityContextMenu.x}
        y={entityContextMenu.y}
        items={entityContextMenu.items}
        onClose={entityContextMenu.close}
      />

      <EntityHoverCard
        isOpen={entityHover.isOpen}
        entry={entityHover.hoveredEntry}
        candidates={entityHover.candidates}
        needsChoice={entityHover.needsChoice}
        onSelectCandidate={entityHover.selectCandidate}
        anchorRect={entityHover.anchorRect}
        onMouseEnter={entityHover.handleCardMouseEnter}
        onMouseLeave={entityHover.handleCardMouseLeave}
      />

      <AiAssistantModal
        isOpen={isAiModalOpen}
        onClose={() => setIsAiModalOpen(false)}
        selectedText={aiSelection}
        surroundingContext={aiContext}
        settings={settings}
        onApplyResult={handleApplyAiResult}
      />
    </div>
  );
};
