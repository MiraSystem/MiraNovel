import React, { useState, useEffect, useRef, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { BinderNode, DocumentFrontmatter, DocumentMeta } from "../types/project";
import { AppSettings } from "../types/settings";
import { CodexEntry } from "../types/codex";
import { EditorPane } from "./EditorPane";
import { projectApi } from "../api/projectApi";
import { FileText } from "lucide-react";

export type SplitMode = "none" | "vertical" | "horizontal";

interface Props {
  activeNode: BinderNode | null;
  body: string;
  onChangeBody: (newBody: string, counts?: { words: number; chars: number }) => void;
  wordCount: number;
  charCount: number;
  isCompositionMode: boolean;
  onToggleComposition: () => void;
  isTypewriterMode: boolean;
  onToggleTypewriter: () => void;
  nodes: BinderNode[];
  projectPath: string | null;
  settings?: AppSettings;
  codexEntries?: CodexEntry[];
  onSaveCodex?: (entry: CodexEntry) => void | Promise<void>;
  onOpenEntity?: (entry: CodexEntry) => void;
  onLookupDictionary?: (word: string) => void;
}

export const SplitEditorContainer: React.FC<Props> = ({
  activeNode,
  body,
  onChangeBody,
  wordCount,
  charCount,
  isCompositionMode,
  onToggleComposition,
  isTypewriterMode,
  onToggleTypewriter,
  nodes,
  projectPath,
  settings,
  codexEntries,
  onSaveCodex,
  onOpenEntity,
  onLookupDictionary,
}) => {
  const { t } = useTranslation();
  const [splitMode, setSplitMode] = useState<SplitMode>("none");
  const [secondNodeId, setSecondNodeId] = useState<string | null>(null);
  const [secondBody, setSecondBody] = useState<string>("");
  const [secondWords, setSecondWords] = useState(0);
  const [secondChars, setSecondChars] = useState(0);

  // Metadaten und Frontmatter des zweiten Dokuments im Speicher halten
  const secondMetaRef = useRef<DocumentMeta | null>(null);
  const secondFmRef = useRef<DocumentFrontmatter | null>(null);

  // Referenzen für asynchrone Schreibabsicherung & Queue
  const activeSecondNodeIdRef = useRef<string | null>(secondNodeId);
  activeSecondNodeIdRef.current = secondNodeId;

  const loadRequestIdRef = useRef(0);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isSavingRef = useRef(false);
  const pendingSaveRef = useRef<{
    nodeId: string;
    body: string;
    words: number;
    chars: number;
  } | null>(null);

  // Zentrale Speicherlogik für den zweiten Editor
  const executeSave = useCallback(
    async (targetNodeId: string, textToSave: string, words: number, chars: number) => {
      if (!projectPath || !targetNodeId) return;

      isSavingRef.current = true;
      try {
        const baseFm = secondFmRef.current || {
          id: targetNodeId,
          language: "de-DE",
          updatedAt: new Date().toISOString(),
          wordCount: words,
          charCount: chars,
        };

        const updatedFm: DocumentFrontmatter = {
          ...baseFm,
          updatedAt: new Date().toISOString(),
          wordCount: words,
          charCount: chars,
        };

        await projectApi.saveDocument(
          projectPath,
          targetNodeId,
          updatedFm,
          textToSave,
          secondMetaRef.current || undefined
        );

        secondFmRef.current = updatedFm;
      } catch (err) {
        console.error("Fehler beim Speichern im geteilten Editor:", err);
      } finally {
        isSavingRef.current = false;

        // Falls während des Speichervorgangs neue Änderungen aufgelaufen sind, direkt nachziehen
        if (
          pendingSaveRef.current &&
          pendingSaveRef.current.nodeId === targetNodeId &&
          pendingSaveRef.current.body !== textToSave
        ) {
          const next = pendingSaveRef.current;
          pendingSaveRef.current = null;
          executeSave(next.nodeId, next.body, next.words, next.chars);
        }
      }
    },
    [projectPath]
  );

  // Ausstehende Speicherungen sofort synchron erzwingen
  const flushPendingSave = useCallback(() => {
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    if (pendingSaveRef.current) {
      const pending = pendingSaveRef.current;
      pendingSaveRef.current = null;
      executeSave(pending.nodeId, pending.body, pending.words, pending.chars);
    }
  }, [executeSave]);

  // Initialisiere zweites Dokument, wenn Split-Ansicht aktiviert wird
  useEffect(() => {
    if (splitMode !== "none" && !secondNodeId && nodes.length > 1) {
      const otherNode = nodes.find((n) => n.id !== activeNode?.id && n.type === "text");
      if (otherNode) {
        setSecondNodeId(otherNode.id);
      }
    }
  }, [splitMode, secondNodeId, nodes, activeNode?.id]);

  // Zweites Dokument laden mit Absicherung gegen Race Conditions
  useEffect(() => {
    if (!secondNodeId || !projectPath) return;

    // Vor dem Wechsel vorheriges Dokument abspeichern
    flushPendingSave();

    const currentReqId = ++loadRequestIdRef.current;

    projectApi
      .loadDocument(projectPath, secondNodeId)
      .then(([doc, meta]) => {
        if (currentReqId !== loadRequestIdRef.current) return;

        secondFmRef.current = doc.frontmatter;
        secondMetaRef.current = meta;

        setSecondBody(doc.body);
        const w = doc.body.trim().length > 0 ? doc.body.trim().split(/\s+/).length : 0;
        setSecondWords(w);
        setSecondChars(doc.body.length);
      })
      .catch((err) => {
        if (currentReqId === loadRequestIdRef.current) {
          console.error("Fehler beim Laden des zweiten Dokuments:", err);
        }
      });

    return () => {
      flushPendingSave();
    };
  }, [secondNodeId, projectPath, flushPendingSave]);

  // Textänderungen im zweiten Editor: State sofort, Speichern debounced
  const handleSecondBodyChange = (newBody: string, w: number, c: number) => {
    setSecondBody(newBody);
    setSecondWords(w);
    setSecondChars(c);

    if (secondNodeId) {
      pendingSaveRef.current = {
        nodeId: secondNodeId,
        body: newBody,
        words: w,
        chars: c,
      };

      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
      }

      saveTimerRef.current = setTimeout(() => {
        if (pendingSaveRef.current) {
          const toSave = pendingSaveRef.current;
          pendingSaveRef.current = null;
          executeSave(toSave.nodeId, toSave.body, toSave.words, toSave.chars);
        }
      }, 400);
    }
  };

  const secondNode = nodes.find((n) => n.id === secondNodeId) || null;
  // Nur Text-Knoten anbieten, die nicht bereits im ersten Editor aktiv sind
  const textNodes = nodes.filter((n) => n.type === "text" && n.id !== activeNode?.id);

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden relative">
      {/* Editor Panes */}
      <div
        className={`flex-1 flex overflow-hidden ${
          splitMode === "horizontal" ? "flex-col" : "flex-row"
        }`}
      >
        {/* Primary Editor Pane */}
        <div className="flex-1 overflow-hidden h-full">
          <EditorPane
            activeNode={activeNode}
            body={body}
            onChangeBody={(newBody, words, chars) => onChangeBody(newBody, { words, chars })}
            wordCount={wordCount}
            charCount={charCount}
            isCompositionMode={isCompositionMode}
            onToggleComposition={onToggleComposition}
            isTypewriterMode={isTypewriterMode}
            onToggleTypewriter={onToggleTypewriter}
            settings={settings}
            codexEntries={codexEntries}
            onSaveCodex={onSaveCodex}
            onOpenEntity={onOpenEntity}
            onLookupDictionary={onLookupDictionary}
            splitMode={splitMode}
            projectPath={projectPath}
            onChangeSplitMode={(mode) => {
              flushPendingSave();
              setSplitMode(mode);
            }}
          />
        </div>

        {/* Secondary Editor Pane (when split is active) */}
        {splitMode !== "none" && (
          <div
            className={`flex-1 overflow-hidden h-full flex flex-col ${
              splitMode === "vertical" ? "border-l border-border" : "border-t border-border"
            }`}
          >
            {/* Header with document switcher for Pane 2 */}
            <div className="h-8 border-b border-border bg-muted/30 px-3 flex items-center justify-between">
              <div className="flex items-center space-x-1.5 text-xs text-muted-foreground">
                <FileText className="w-3.5 h-3.5" />
                <span className="font-medium text-[11px]">
                  {t("views.secondDocument", "Zweites Dokument")}:
                </span>
                <select
                  value={secondNodeId || ""}
                  onChange={(e) => {
                    flushPendingSave();
                    setSecondNodeId(e.target.value);
                  }}
                  className="bg-transparent text-xs font-semibold text-foreground border-none outline-hidden cursor-pointer"
                >
                  {textNodes.map((n) => (
                    <option key={n.id} value={n.id}>
                      {n.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex-1 overflow-hidden">
              <EditorPane
                activeNode={secondNode}
                body={secondBody}
                onChangeBody={handleSecondBodyChange}
                wordCount={secondWords}
                charCount={secondChars}
                isCompositionMode={false}
                onToggleComposition={() => {}}
                isTypewriterMode={false}
                onToggleTypewriter={() => {}}
                settings={settings}
                codexEntries={codexEntries}
                onSaveCodex={onSaveCodex}
                onOpenEntity={onOpenEntity}
                onLookupDictionary={onLookupDictionary}
                projectPath={projectPath}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
