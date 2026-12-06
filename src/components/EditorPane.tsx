import React from "react";
import { useTranslation } from "react-i18next";
import { BinderNode } from "../types/project";
import { AppSettings } from "../types/settings";
import { CodexEntry } from "../types/codex";
import { TipTapEditor } from "./TipTapEditor";
import { FileText } from "lucide-react";

interface EditorPaneProps {
  activeNode: BinderNode | null;
  body: string;
  onChangeBody: (newBody: string, words: number, chars: number) => void;
  wordCount?: number;
  charCount?: number;
  isCompositionMode: boolean;
  onToggleComposition: () => void;
  isTypewriterMode: boolean;
  onToggleTypewriter: () => void;
  settings?: AppSettings;
  codexEntries?: CodexEntry[];
  onSaveCodex?: (entry: CodexEntry) => void | Promise<void>;
  onOpenEntity?: (entry: CodexEntry) => void;
  onLookupDictionary?: (word: string) => void;
  splitMode?: "none" | "vertical" | "horizontal";
  onChangeSplitMode?: (mode: "none" | "vertical" | "horizontal") => void;
  projectPath?: string | null;
}

export const EditorPane: React.FC<EditorPaneProps> = ({
  activeNode,
  body,
  onChangeBody,
  isCompositionMode,
  onToggleComposition,
  isTypewriterMode,
  onToggleTypewriter,
  settings,
  codexEntries,
  onSaveCodex,
  onOpenEntity,
  onLookupDictionary,
  splitMode,
  onChangeSplitMode,
  projectPath,
}) => {
  const { t } = useTranslation();

  if (!activeNode) {
    return (
      <main className="flex-1 flex flex-col items-center justify-center text-slate-400 dark:text-slate-500 text-sm select-none p-8 bg-slate-50/50 dark:bg-slate-900/50">
        <div className="p-4 rounded-full bg-slate-100 dark:bg-slate-800 mb-3">
          <FileText className="w-8 h-8 text-slate-300 dark:text-slate-600" />
        </div>
        <p className="font-serif italic">
          {t("binder.empty", "Wähle ein Dokument aus dem Binder aus, um mit dem Schreiben zu beginnen.")}
        </p>
      </main>
    );
  }

  return (
    <main className="flex-1 flex flex-col h-full bg-white dark:bg-slate-900 overflow-hidden">
      <div className="flex-1 overflow-hidden">
        <TipTapEditor
          key={activeNode.id}
          title={activeNode.title}
          initialContent={body}
          documentId={activeNode.id}
          onChange={onChangeBody}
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
          onChangeSplitMode={onChangeSplitMode}
          projectPath={projectPath}
        />
      </div>
    </main>
  );
};
