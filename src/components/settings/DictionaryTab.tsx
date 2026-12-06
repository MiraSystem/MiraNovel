import React, { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { BookA, Languages } from "lucide-react";
import { AppSettings } from "../../types/settings";
import { MANUSCRIPT_LANGUAGES } from "./settingsLanguages";
import { activeManuscriptLanguage, buildAuthorWordsPatch, getAuthorWords, mergeNewWords } from "./authorDictionary";
import { parseDictionaryFile } from "./parseDictionaryFile";
import { downloadTextFile } from "./downloadTextFile";
import { useCopyFeedback } from "./useCopyFeedback";
import { AddWordInput } from "./AddWordInput";
import { DictionaryToolbar } from "./DictionaryToolbar";
import { StatusMessage, StatusMessageData } from "./StatusMessage";
import { WordChipList } from "./WordChipList";

interface Props {
  settings: AppSettings;
  onUpdate: (partial: Partial<AppSettings>) => void;
}

export const DictionaryTab: React.FC<Props> = ({ settings, onUpdate }) => {
  const { t } = useTranslation();
  const [selectedLang, setSelectedLang] = useState(() => activeManuscriptLanguage(settings));
  const [searchTerm, setSearchTerm] = useState("");
  const [message, setMessage] = useState<StatusMessageData | null>(null);
  const { copied, copy } = useCopyFeedback();

  const words = getAuthorWords(settings, selectedLang);
  const saveWords = (next: string[]) => onUpdate(buildAuthorWordsPatch(settings, selectedLang, next));

  const filteredWords = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return term ? words.filter((w) => w.toLowerCase().includes(term)) : words;
  }, [words, searchTerm]);

  const handleClear = () => {
    if (window.confirm(t("settings.dict.confirmClear", "Möchtest du wirklich alle Wörter aus diesem Wörterbuch entfernen?"))) {
      saveWords([]);
    }
  };

  const handleImport = async (file: File) => {
    try {
      const imported = parseDictionaryFile(file.name, await file.text());
      const added = mergeNewWords(words, imported);
      if (added.length > 0) saveWords([...words, ...added]);
      setMessage({
        type: "success",
        text: t("settings.dict.importResult", "{{added}} neue Wörter importiert, {{skipped}} bereits vorhanden.", {
          added: added.length,
          skipped: imported.length - added.length,
        }),
      });
    } catch {
      setMessage({ type: "error", text: t("settings.dict.jsonParseError", "Ungültige JSON-Wörterbuchdatei.") });
    }
  };

  const handleCopy = async () => {
    const ok = await copy(words.join("\n"));
    if (!ok) setMessage({ type: "error", text: t("common.copyFailed", "Kopieren nicht möglich.") });
  };

  return (
    <div className="space-y-4 max-w-xl">
      <div>
        <div className="flex items-center justify-between mb-1">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-neutral-100 flex items-center gap-2">
            <BookA className="w-4 h-4 text-blue-500" />
            <span>{t("settings.dict.title", "Benutzerwörterbuch des Autors")}</span>
          </h3>
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 font-mono font-medium border border-blue-500/20">
            {words.length} {t("settings.dict.wordsCount", "Einträge")}
          </span>
        </div>
        <p className="text-slate-500 dark:text-neutral-400 text-[11px] mb-3">
          {t(
            "settings.dict.desc",
            "Eigennamen, Fantasy-Begriffe und Fachwörter, die bei der Rechtschreibprüfung nicht als Fehler markiert werden sollen.",
          )}
        </p>

        <label className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-neutral-950/60 border border-slate-200 dark:border-neutral-800 mb-4">
          <Languages className="w-4 h-4 text-slate-400 shrink-0" />
          <span className="text-xs font-medium text-slate-600 dark:text-neutral-300">
            {t("settings.dict.selectLang", "Wörterbuch für Sprache:")}
          </span>
          <select
            value={selectedLang}
            onChange={(e) => {
              setSelectedLang(e.target.value);
              setMessage(null);
            }}
            className="flex-1 bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-700 rounded-lg px-2.5 py-1 text-xs text-slate-800 dark:text-neutral-200 focus:outline-none focus:border-amber-500"
          >
            {MANUSCRIPT_LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                {l.flag} {l.label} ({l.code})
              </option>
            ))}
          </select>
        </label>

        <div className="mb-2">
          <AddWordInput
            existing={words}
            onAdd={(word) => saveWords([...words, word])}
            placeholder={t("settings.dict.placeholder", "Neues Wort hinzufügen (z. B. Charaktername, Ort)...")}
          />
        </div>

        <StatusMessage message={message} />

        <DictionaryToolbar
          searchTerm={searchTerm}
          onSearch={setSearchTerm}
          hasWords={words.length > 0}
          copied={copied}
          onImport={handleImport}
          onExport={() => downloadTextFile(words.join("\n"), `miranovel_dictionary_${selectedLang}.txt`)}
          onCopy={handleCopy}
          onClear={handleClear}
        />

        <WordChipList
          words={filteredWords}
          onRemove={(word) => saveWords(words.filter((w) => w !== word))}
          emptyText={
            words.length === 0
              ? t("settings.dict.empty", "Noch keine eigenen Wörter für diese Sprache hinterlegt.")
              : t("settings.dict.noSearchResults", "Keine Wörter passend zur Suche gefunden.")
          }
          className="bg-slate-50 dark:bg-neutral-950/80 p-3 rounded-xl border border-slate-200 dark:border-neutral-800 min-h-[160px] max-h-[260px] overflow-y-auto"
          chipClassName="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-700 text-slate-700 dark:text-neutral-200 text-xs shadow-2xs"
        />
      </div>
    </div>
  );
};
