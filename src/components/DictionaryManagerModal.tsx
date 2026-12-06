import React, { useState, useEffect } from "react";
import {
  X,
  BookA,
  Download,
  Trash2,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  SpellCheck,
  BookOpen,
  Layers,
  ShieldCheck,
} from "lucide-react";
import { hunspellApi, HunspellCatalogV2, DictionaryStatus, LanguageComponent } from "../api/hunspellApi";
import { dictionaryManagerApi } from "../api/dictionaryManagerApi";

interface DictionaryManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const DictionaryManagerModal: React.FC<DictionaryManagerModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<"hunspell" | "thesaurus" | "create">("hunspell");

  // Hunspell & Catalog state
  const [catalog, setCatalog] = useState<HunspellCatalogV2 | null>(null);
  const [statusList, setStatusList] = useState<DictionaryStatus[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [actionInProgress, setActionInProgress] = useState<string | null>(null);

  // Creator state
  const [language, setLanguage] = useState("tr-TR");
  const [format, setFormat] = useState("csv");
  const [content, setContent] = useState(
    "word,synonym,group_id\ngüzel,hoş,1\ngüzel,alımlı,1\ncevap,yanıt,2\n"
  );
  const [targetPath, setTargetPath] = useState("");
  const [sourceName, setSourceName] = useState("Manuell");
  const [licenseName, setLicenseName] = useState("Eigene / Freie Lizenz");
  const [sourceUrl, setSourceUrl] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [overwrite, setOverwrite] = useState(false);

  const [statusMessage, setStatusMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);

  const loadAll = async () => {
    setIsLoading(true);
    setErrorMessage("");
    try {
      const cat = await hunspellApi.getCatalog();
      setCatalog(cat);
      const list = await hunspellApi.listStatus(cat);
      setStatusList(list);
    } catch (err: any) {
      setErrorMessage(err?.toString() || "Fehler beim Laden des Wörterbuch-Status");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadAll();
      dictionaryManagerApi
        .getDefaultTargetPath(language)
        .then((path) => setTargetPath(path))
        .catch(() => {});
    }
  }, [isOpen, language]);

  if (!isOpen) return null;

  const handleInstallComponent = async (langCode: string, comp: LanguageComponent) => {
    const key = `${langCode}-${comp.type}`;
    setActionInProgress(key);
    setStatusMessage("");
    setErrorMessage("");
    try {
      const msg = await hunspellApi.installComponent(langCode, comp);
      setStatusMessage(msg);
      await loadAll();
    } catch (err: any) {
      setErrorMessage(err?.toString() || "Installationsfehler");
    } finally {
      setActionInProgress(null);
    }
  };

  const handleUninstall = async (langCode: string) => {
    setActionInProgress(langCode);
    setStatusMessage("");
    setErrorMessage("");
    try {
      const msg = await hunspellApi.uninstallLanguage(langCode);
      setStatusMessage(msg);
      await loadAll();
    } catch (err: any) {
      setErrorMessage(err?.toString() || "Fehler bei der Deinstallation");
    } finally {
      setActionInProgress(null);
    }
  };

  const handleCreateDatabase = async () => {
    if (!agreed) {
      setErrorMessage("Bitte bestätige die Nutzungsrechte, um fortzufahren.");
      return;
    }
    if (!targetPath.trim()) {
      setErrorMessage("Bitte gib einen Zielpfad für die SQLite-Datenbank an.");
      return;
    }

    setIsProcessing(true);
    setErrorMessage("");
    setStatusMessage("");

    try {
      const res = await dictionaryManagerApi.createDatabase({
        targetPath,
        language,
        content,
        format,
        source: sourceName,
        license: licenseName,
        sourceUrl,
        overwrite,
      });

      setStatusMessage(res.message);
      await loadAll();
    } catch (err: any) {
      setErrorMessage(err?.toString() || "Fehler beim Erstellen der SQLite-Datenbank");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl w-full max-w-4xl flex flex-col max-h-[90vh] overflow-hidden text-slate-800 dark:text-slate-100">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
          <div className="flex items-center space-x-3">
            <BookA className="w-5 h-5 text-indigo-500" />
            <div>
              <h2 className="text-lg font-semibold">Wörterbuchverwaltung (Dictionary Manager)</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Hunspell-Rechtschreibung (.aff/.dic) & SQLite-Synonyme (dilek_*.db)
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-slate-200 dark:border-slate-800 bg-slate-100/50 dark:bg-slate-800/30 px-6 pt-2">
          <button
            onClick={() => setActiveTab("hunspell")}
            className={`flex items-center space-x-2 px-4 py-2.5 text-xs font-semibold border-b-2 transition ${
              activeTab === "hunspell"
                ? "border-indigo-600 text-indigo-600 dark:text-indigo-400"
                : "border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
            }`}
          >
            <SpellCheck className="w-4 h-4" />
            <span>A. Rechtschreibung (Hunspell)</span>
          </button>
          <button
            onClick={() => setActiveTab("thesaurus")}
            className={`flex items-center space-x-2 px-4 py-2.5 text-xs font-semibold border-b-2 transition ${
              activeTab === "thesaurus"
                ? "border-indigo-600 text-indigo-600 dark:text-indigo-400"
                : "border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>B. Synonyme (SQLite)</span>
          </button>
          <button
            onClick={() => setActiveTab("create")}
            className={`flex items-center space-x-2 px-4 py-2.5 text-xs font-semibold border-b-2 transition ${
              activeTab === "create"
                ? "border-indigo-600 text-indigo-600 dark:text-indigo-400"
                : "border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>Eigenes Wörterbuch erstellen</span>
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-4 overflow-y-auto flex-1 text-sm">
          {/* Alerts */}
          {errorMessage && (
            <div className="flex items-center space-x-2 p-3 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg text-red-600 dark:text-red-400 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {statusMessage && (
            <div className="flex items-center space-x-2 p-3 bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-900 rounded-lg text-green-600 dark:text-green-400 text-xs">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{statusMessage}</span>
            </div>
          )}

          {/* Tab A: Hunspell Spelling */}
          {activeTab === "hunspell" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                    Hunspell Rechtschreibprüfung (.aff & .dic)
                  </h3>
                  <p className="text-xs text-slate-500">
                    Quelle: Verifizierte Repositories (wooorm/dictionaries, LibreOffice). Funktioniert nach Download 100% offline.
                  </p>
                </div>
                <button
                  onClick={loadAll}
                  disabled={isLoading}
                  className="flex items-center space-x-1 px-3 py-1.5 text-xs bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
                  <span>Aktualisieren</span>
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3">
                {statusList.map((item) => {
                  const catLang = catalog?.languages.find((l) => l.code === item.code);
                  const spellingComp = catLang?.components.find((c) => c.type === "spelling");
                  const inProgress = actionInProgress === `${item.code}-spelling` || actionInProgress === item.code;

                  return (
                    <div
                      key={item.code}
                      className="flex items-center justify-between p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center space-x-2">
                          <span className="font-semibold text-sm">{item.name}</span>
                          <span className="text-xs px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-700 font-mono">
                            {item.code}
                          </span>
                          {item.spelling_installed ? (
                            <span className="text-xs px-2 py-0.5 rounded-full bg-green-100 dark:bg-green-950 text-green-700 dark:text-green-300 font-medium flex items-center space-x-1">
                              <ShieldCheck className="w-3 h-3" />
                              <span>Installiert & Offline aktiv</span>
                            </span>
                          ) : (
                            <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 font-medium">
                              Nicht installiert
                            </span>
                          )}
                        </div>

                        <div className="flex items-center space-x-4 text-xs text-slate-500">
                          {item.spelling_source && (
                            <span>Quelle: <em>{item.spelling_source}</em></span>
                          )}
                          {item.spelling_license && (
                            <span>Lizenz: <strong>{item.spelling_license}</strong></span>
                          )}
                          {item.spelling_version && (
                            <span>Version: {item.spelling_version}</span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center space-x-2">
                        {spellingComp && !item.spelling_installed && (
                          <button
                            onClick={() => handleInstallComponent(item.code, spellingComp)}
                            disabled={inProgress}
                            className="flex items-center space-x-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold transition"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>{inProgress ? "Lädt..." : "Installieren"}</span>
                          </button>
                        )}

                        {item.spelling_installed && (
                          <button
                            onClick={() => handleUninstall(item.code)}
                            disabled={inProgress}
                            className="flex items-center space-x-1.5 px-3 py-1.5 bg-red-100 dark:bg-red-950/40 hover:bg-red-200 text-red-600 dark:text-red-400 rounded-lg text-xs font-semibold transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Entfernen</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Tab B: Thesaurus (SQLite dilek_*.db) */}
          {activeTab === "thesaurus" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                    Synonyme & Wortbedeutungen (SQLite)
                  </h3>
                  <p className="text-xs text-slate-500">
                    Verwaltung der `dilek_*.db`-Datenbanken (z. B. Dilek Sözlük, OpenThesaurus).
                  </p>
                </div>
                <button
                  onClick={loadAll}
                  disabled={isLoading}
                  className="flex items-center space-x-1 px-3 py-1.5 text-xs bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
                  <span>Aktualisieren</span>
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3">
                {statusList.map((item) => {
                  const catLang = catalog?.languages.find((l) => l.code === item.code);
                  const thesaurusComp = catLang?.components.find((c) => c.type === "thesaurus");
                  const inProgress = actionInProgress === `${item.code}-thesaurus` || actionInProgress === item.code;

                  return (
                    <div
                      key={item.code}
                      className="flex items-center justify-between p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center space-x-2">
                          <span className="font-semibold text-sm">{item.name}</span>
                          <span className="text-xs px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-700 font-mono">
                            {item.code}
                          </span>
                          {item.thesaurus_installed ? (
                            <span className="text-xs px-2 py-0.5 rounded-full bg-green-100 dark:bg-green-950 text-green-700 dark:text-green-300 font-medium">
                              Datenbank aktiv
                            </span>
                          ) : (
                            <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 font-medium">
                              Keine SQLite-DB vorhanden
                            </span>
                          )}
                        </div>

                        <div className="flex items-center space-x-4 text-xs text-slate-500">
                          {item.thesaurus_source && (
                            <span>Quelle: <em>{item.thesaurus_source}</em></span>
                          )}
                          {item.thesaurus_license && (
                            <span>Lizenz: <strong>{item.thesaurus_license}</strong></span>
                          )}
                          {item.db_path && (
                            <span className="font-mono text-[10px] text-slate-400 truncate max-w-xs" title={item.db_path}>
                              {item.db_path}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center space-x-2">
                        {thesaurusComp && thesaurusComp.url && !item.thesaurus_installed && (
                          <button
                            onClick={() => handleInstallComponent(item.code, thesaurusComp)}
                            disabled={inProgress}
                            className="flex items-center space-x-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold transition"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>{inProgress ? "Lädt..." : "Installieren"}</span>
                          </button>
                        )}
                        {item.thesaurus_installed && (
                          <span className="text-xs text-green-600 font-medium px-2 py-1 bg-green-50 dark:bg-green-950/30 rounded">
                            Eingebunden
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Tab 3: Creator */}
          {activeTab === "create" && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                    Zielsprache
                  </label>
                  <select
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                    className="w-full bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-xs"
                  >
                    <option value="tr-TR">Türkçe (tr-TR)</option>
                    <option value="de-DE">Deutsch (de-DE)</option>
                    <option value="en-US">English (en-US)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                    Quellformat
                  </label>
                  <select
                    value={format}
                    onChange={(e) => setFormat(e.target.value)}
                    className="w-full bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-xs"
                  >
                    <option value="csv">CSV (word,synonym,group_id)</option>
                    <option value="tsv">TSV (Tab-getrennt)</option>
                    <option value="json">JSON Array</option>
                    <option value="txt">TXT (wort;synonym1,synonym2)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                  Inhalt / Quelldaten
                </label>
                <textarea
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  rows={4}
                  className="w-full font-mono text-xs bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg p-2.5 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Quelle</label>
                  <input
                    type="text"
                    value={sourceName}
                    onChange={(e) => setSourceName(e.target.value)}
                    className="w-full bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Lizenz</label>
                  <input
                    type="text"
                    value={licenseName}
                    onChange={(e) => setLicenseName(e.target.value)}
                    className="w-full bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">URL (optional)</label>
                  <input
                    type="text"
                    value={sourceUrl}
                    onChange={(e) => setSourceUrl(e.target.value)}
                    className="w-full bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-1.5 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">Ziel-Dateipfad</label>
                <input
                  type="text"
                  value={targetPath}
                  onChange={(e) => setTargetPath(e.target.value)}
                  className="w-full bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-1.5 text-xs font-mono"
                />
              </div>

              <div className="space-y-1">
                <label className="flex items-center space-x-2 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={agreed}
                    onChange={(e) => setAgreed(e.target.checked)}
                    className="rounded border-slate-300 text-indigo-600"
                  />
                  <span>Ich besitze die Nutzungsrechte für diesen Import und dessen Verwendung.</span>
                </label>
                <label className="flex items-center space-x-2 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={overwrite}
                    onChange={(e) => setOverwrite(e.target.checked)}
                    className="rounded border-slate-300 text-indigo-600"
                  />
                  <span>Vorhandene Datenbank überschreiben (falls bereits vorhanden).</span>
                </label>
              </div>

              <button
                onClick={handleCreateDatabase}
                disabled={isProcessing}
                className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition"
              >
                {isProcessing ? "Erstelle..." : "SQLite-Datenbank erstellen"}
              </button>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end px-6 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-lg transition"
          >
            Schließen
          </button>
        </div>
      </div>
    </div>
  );
};
