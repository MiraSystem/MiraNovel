import React, { useState, useEffect, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { BookOpen, Search, Loader2, AlertCircle, Sparkles, ChevronDown, ChevronRight, X } from "lucide-react";
import { dictionaryApi } from "../../api/dictionaryApi";
import type { DictionaryInfo, DictionaryLookupResult } from "../../types/dictionary";

interface Props {
  projectLanguage: string;
  initialQuery?: { word: string; timestamp: number } | null;
}

export const InspectorDictionary: React.FC<Props> = ({ projectLanguage, initialQuery }) => {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [dictInfo, setDictInfo] = useState<DictionaryInfo | null>(null);
  const [lookupResult, setLookupResult] = useState<DictionaryLookupResult | null>(null);
  const [lastSearchedWord, setLastSearchedWord] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    dictionaryApi.getInfo(projectLanguage).then((info) => active && setDictInfo(info));
    return () => { active = false; };
  }, [projectLanguage]);

  const handleSearch = useCallback(async (wordToSearch?: string) => {
    const query = (wordToSearch !== undefined ? wordToSearch : searchTerm).trim();
    if (!query) return;
    setIsLoading(true);
    setLastSearchedWord(query);
    try {
      setLookupResult(await dictionaryApi.lookup(projectLanguage, query));
    } catch {
      setLookupResult({
        found: false,
        query,
        language: projectLanguage,
        dictionaryName: dictInfo?.dictionaryName || "Wörterbuch",
        entries: [],
        message: t("inspector.dictionary.error", "Fehler bei der Suche im Wörterbuch."),
      });
    } finally {
      setIsLoading(false);
    }
  }, [searchTerm, projectLanguage, dictInfo?.dictionaryName, t]);

  useEffect(() => {
    if (initialQuery?.word) {
      setSearchTerm(initialQuery.word);
      setIsOpen(true);
      void handleSearch(initialQuery.word);
    }
  }, [initialQuery, handleSearch]);

  return (
    <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 p-2.5 space-y-2.5">
      <div
        className="flex items-center justify-between cursor-pointer select-none"
        onClick={() => setIsOpen((prev) => !prev)}
      >
        <div className="flex items-center gap-1.5 font-semibold text-[11px] text-slate-700 dark:text-slate-300">
          <BookOpen className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
          <span>{t("inspector.dictionary.title", "Wörterbuch")}</span>
        </div>
        <div className="flex items-center gap-1.5">
          {dictInfo && (
            <span
              className="text-[10px] px-1.5 py-0.2 rounded bg-indigo-100 text-indigo-700 dark:bg-indigo-950/80 dark:text-indigo-300 font-medium truncate max-w-[125px]"
              title={dictInfo.dictionaryName}
            >
              {dictInfo.dictionaryName}
            </span>
          )}
          {isOpen ? <ChevronDown className="w-3.5 h-3.5 text-slate-400" /> : <ChevronRight className="w-3.5 h-3.5 text-slate-400" />}
        </div>
      </div>

      {isOpen && (
        <div className="space-y-2.5 text-xs pt-1">
          <div className="text-[10px] text-slate-500 dark:text-slate-400 flex items-center justify-between border-b border-slate-200/60 dark:border-slate-700/60 pb-1.5">
            <span>
              {t("inspector.dictionary.activeLanguage", "Projektsprache:")}{" "}
              <strong className="text-slate-700 dark:text-slate-200">
                {dictInfo?.languageLabel || projectLanguage}
              </strong>
            </span>
            {dictInfo?.installed && <span className="text-emerald-600 dark:text-emerald-400 font-medium">● aktiv</span>}
          </div>

          {dictInfo && !dictInfo.installed && (
            <div className="p-2 rounded bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 text-amber-800 dark:text-amber-300 text-[11px] flex items-start gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-500" />
              <span>{dictInfo.description}</span>
            </div>
          )}

          <div className="flex gap-1.5">
            <div className="relative flex-1">
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && void handleSearch()}
                placeholder={t("inspector.dictionary.placeholder", "Wort nachschlagen...")}
                className="w-full text-xs py-1.5 pl-2 pr-6 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm("")}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-0.5"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => void handleSearch()}
              disabled={isLoading || !searchTerm.trim() || Boolean(dictInfo && !dictInfo.installed)}
              className="px-2.5 py-1.5 rounded bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-medium text-xs flex items-center gap-1 transition-colors cursor-pointer shrink-0"
              title={t("inspector.dictionary.searchButton", "Suchen")}
            >
              {isLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
              <span>{t("common.search", "Suchen")}</span>
            </button>
          </div>

          {isLoading && (
            <div className="flex items-center justify-center gap-2 py-3 text-slate-500 dark:text-slate-400 text-xs">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-500" />
              <span>{t("inspector.dictionary.loading", "Wörterbuch wird durchsucht...")}</span>
            </div>
          )}

          {!isLoading && lookupResult && (
            <div className="space-y-3 pt-1">
              {lookupResult.found && lookupResult.entries.length > 0 ? (
                lookupResult.entries.map((entry, idx) => (
                  <div
                    key={`${entry.word}-${idx}`}
                    className="p-2.5 rounded-md bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 space-y-2 shadow-xs"
                  >
                    <div className="flex items-start justify-between gap-1 border-b border-slate-100 dark:border-slate-800 pb-1.5">
                      <div>
                        <span className="font-bold text-sm text-slate-900 dark:text-slate-100">
                          {entry.word}
                        </span>
                        {entry.phonetic && (
                          <span className="text-[11px] text-slate-400 font-mono ml-1.5">
                            {entry.phonetic}
                          </span>
                        )}
                      </div>
                      {entry.etymology && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 italic shrink-0">
                          {entry.etymology}
                        </span>
                      )}
                    </div>

                    <div className="space-y-2">
                      {entry.meanings.map((meaning, mIdx) => {
                        const pos = meaning.partOfSpeech || (meaning as { part_of_speech?: string }).part_of_speech;
                        return (
                          <div key={mIdx} className="text-xs space-y-1">
                            <div className="flex items-baseline gap-1.5">
                              <span className="text-indigo-600 dark:text-indigo-400 font-bold text-[11px]">
                                {mIdx + 1}.
                              </span>
                              {pos && (
                                <span className="text-[10px] font-semibold uppercase px-1 py-0.2 rounded bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300">
                                  {pos}
                                </span>
                              )}
                              <span className="text-slate-800 dark:text-slate-200 leading-snug">
                                {meaning.definition}
                              </span>
                            </div>

                            {meaning.examples && meaning.examples.length > 0 && (
                              <ul className="pl-4 space-y-0.5 text-[11px] text-slate-600 dark:text-slate-400 italic">
                                {meaning.examples.map((ex, eIdx) => (
                                  <li key={eIdx}>„{ex}“</li>
                                ))}
                              </ul>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {entry.idioms && entry.idioms.length > 0 && (
                      <div className="pt-1.5 border-t border-slate-100 dark:border-slate-800/80 space-y-1">
                        <span className="text-[10px] font-semibold text-slate-500 uppercase flex items-center gap-1">
                          <Sparkles className="w-2.5 h-2.5 text-amber-500" />
                          <span>{t("inspector.dictionary.idioms", "Redewendungen & Ausdrücke")}</span>
                        </span>
                        <ul className="pl-3 space-y-0.5 text-[11px] text-slate-700 dark:text-slate-300 list-disc">
                          {entry.idioms.map((idm, iIdx) => (
                            <li key={iIdx}>{idm}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                ))
              ) : (
                <div className="p-3 text-center rounded bg-slate-100 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 text-xs">
                  {lookupResult.message ||
                    t("inspector.dictionary.noResults", "Kein Eintrag für „{{query}}“ gefunden.", {
                      query: lastSearchedWord,
                    })}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
