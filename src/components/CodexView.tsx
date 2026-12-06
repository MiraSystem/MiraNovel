import React, { useState, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { CodexCategory, CodexEntry } from "../types/codex";
import { User, MapPin, Package, Users, Scroll, Plus, Search, Trash2 } from "lucide-react";

interface CodexViewProps {
  entries: CodexEntry[];
  onSaveEntry: (entry: CodexEntry) => void;
  onDeleteEntry: (id: string) => void;
}

export const CodexView: React.FC<CodexViewProps> = ({ entries, onSaveEntry, onDeleteEntry }) => {
  const { t } = useTranslation();
  const [selectedCategory, setSelectedCategory] = useState<CodexCategory | "all">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeEntry, setActiveEntry] = useState<CodexEntry | null>(null);

  // Keep references to active entry and dirty state to flush changes before switching or unmounting
  const activeEntryRef = useRef<CodexEntry | null>(activeEntry);
  const isDirtyRef = useRef(false);

  useEffect(() => {
    activeEntryRef.current = activeEntry;
  }, [activeEntry]);

  // Synchronize activeEntry when external entries prop updates and no unsaved changes exist
  useEffect(() => {
    if (activeEntry && !isDirtyRef.current) {
      const updated = entries.find((e) => e.id === activeEntry.id);
      if (updated && (updated.name !== activeEntry.name || updated.body !== activeEntry.body || updated.category !== activeEntry.category)) {
        setActiveEntry(updated);
      }
    }
  }, [entries]);

  const flushSave = () => {
    if (activeEntryRef.current && isDirtyRef.current) {
      onSaveEntry(activeEntryRef.current);
      isDirtyRef.current = false;
    }
  };

  // Auto-save any pending changes on unmount
  useEffect(() => {
    return () => {
      flushSave();
    };
  }, []);

  const handleSelectEntry = (entry: CodexEntry) => {
    if (activeEntry?.id === entry.id) return;
    flushSave();
    setActiveEntry(entry);
  };

  const handleUpdateActive = (patch: Partial<CodexEntry>) => {
    if (!activeEntry) return;
    const updated = { ...activeEntry, ...patch };
    setActiveEntry(updated);
    activeEntryRef.current = updated;
    isDirtyRef.current = true;
  };

  const handleBlurField = () => {
    flushSave();
  };

  const safeEntries = Array.isArray(entries) ? entries : [];

  const filteredEntries = safeEntries.filter((entry) => {
    if (!entry) return false;
    const matchesCategory = selectedCategory === "all" || entry.category === selectedCategory;
    const q = searchQuery.toLowerCase().trim();
    if (!q) return matchesCategory;

    const entryName = (entry.name || "").toLowerCase();
    const entryAliases = Array.isArray(entry.aliases) ? entry.aliases : [];
    const entryBody = (entry.body || "").toLowerCase();

    const matchesSearch =
      entryName.includes(q) ||
      entryAliases.some((a) => (a || "").toLowerCase().includes(q)) ||
      entryBody.includes(q);
    return matchesCategory && matchesSearch;
  });

  const getCategoryIcon = (cat: CodexCategory) => {
    switch (cat) {
      case "character": return <User className="w-4 h-4 text-purple-500" />;
      case "location": return <MapPin className="w-4 h-4 text-emerald-500" />;
      case "item": return <Package className="w-4 h-4 text-amber-500" />;
      case "faction": return <Users className="w-4 h-4 text-blue-500" />;
      case "lore": return <Scroll className="w-4 h-4 text-rose-500" />;
    }
  };

  const getCategoryLabel = (cat: CodexCategory | "all") => {
    switch (cat) {
      case "all": return t("codex.all", "Alle");
      case "character": return t("codex.category.character", "Figuren");
      case "location": return t("codex.category.location", "Orte");
      case "item": return t("codex.category.item", "Gegenstände");
      case "faction": return t("codex.category.faction", "Fraktionen");
      case "lore": return t("codex.category.lore", "Wissen & Lore");
    }
  };

  const generateCodexId = (): string => {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return `01CX${crypto.randomUUID().replace(/-/g, "").substring(0, 12).toUpperCase()}`;
    }
    return `01CX${Date.now().toString(36).toUpperCase()}${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
  };

  const handleCreateNew = () => {
    flushSave();
    const newEntry: CodexEntry = {
      id: generateCodexId(),
      category: selectedCategory === "all" ? "character" : selectedCategory,
      name: t("codex.newEntryTitle", "Neuer Eintrag"),
      aliases: [],
      tags: [],
      fields: {},
      body: "",
    };
    onSaveEntry(newEntry);
    setActiveEntry(newEntry);
    activeEntryRef.current = newEntry;
    isDirtyRef.current = false;
  };

  const handleDelete = (id: string) => {
    isDirtyRef.current = false;
    onDeleteEntry(id);
    if (activeEntry?.id === id) {
      setActiveEntry(null);
    }
  };

  return (
    <div className="flex-1 flex bg-slate-50/50 dark:bg-slate-950 overflow-hidden select-none">
      {/* Linke Liste & Filter */}
      <div className="w-80 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col h-full">
        <div className="p-3 border-b border-slate-200 dark:border-slate-800 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-serif font-bold text-sm text-slate-800 dark:text-slate-100">
              {t("codex.title", "Story Bible / Codex")}
            </span>
            <button
              onClick={handleCreateNew}
              className="p-1 rounded bg-indigo-600 hover:bg-indigo-700 text-white transition-colors"
              title={t("codex.newEntryTooltip", "Neuen Eintrag erstellen")}
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t("codex.searchPlaceholder", "Suchen nach Namen, Ort...")}
              className="w-full text-xs pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>
        </div>

        {/* Kategorien */}
        <div className="flex gap-1 p-2 border-b border-slate-100 dark:border-slate-800 overflow-x-auto text-[11px]">
          {(["all", "character", "location", "item", "faction", "lore"] as const).map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-2 py-1 rounded transition-colors whitespace-nowrap ${
                selectedCategory === cat
                  ? "bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-medium"
                  : "text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              }`}
            >
              {getCategoryLabel(cat)}
            </button>
          ))}
        </div>

        {/* Eintragsliste */}
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {filteredEntries.map((entry) => (
            <div
              key={entry.id}
              onClick={() => handleSelectEntry(entry)}
              className={`p-2.5 rounded-lg cursor-pointer transition-colors ${
                activeEntry?.id === entry.id
                  ? "bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800"
                  : "hover:bg-slate-100/60 dark:hover:bg-slate-800/60 border border-transparent"
              }`}
            >
              <div className="flex items-center gap-2">
                {getCategoryIcon(entry.category)}
                <span className="font-semibold text-xs text-slate-800 dark:text-slate-200 truncate">{entry.name}</span>
              </div>
              {entry.aliases.length > 0 && (
                <p className="text-[10px] text-slate-400 mt-0.5 truncate">
                  {t("codex.aliasesPrefix", "Aliase")}: {entry.aliases.join(", ")}
                </p>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Rechter Detailbereich */}
      <div className="flex-1 p-8 overflow-y-auto bg-white dark:bg-slate-900">
        {activeEntry ? (
          <div className="max-w-2xl mx-auto space-y-6">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
              <input
                type="text"
                value={activeEntry.name}
                onChange={(e) => handleUpdateActive({ name: e.target.value })}
                onBlur={handleBlurField}
                className="text-2xl font-serif font-bold text-slate-900 dark:text-white bg-transparent focus:outline-none flex-1 mr-4"
              />
              <button
                onClick={() => handleDelete(activeEntry.id)}
                className="p-1.5 rounded hover:bg-red-50 dark:hover:bg-red-950/50 text-red-500 transition-colors"
                title={t("codex.deleteTooltip", "Eintrag löschen")}
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                {t("codex.aliasesLabel", "Aliase / Kosenamen (Kommagetrennt):")}
              </label>
              <input
                type="text"
                value={activeEntry.aliases.join(", ")}
                onChange={(e) =>
                  handleUpdateActive({
                    aliases: e.target.value.split(",").map((s) => s.trim()).filter(Boolean),
                  })
                }
                onBlur={handleBlurField}
                placeholder={t("codex.aliasesPlaceholder", "z. B. Der Ermittler, Kemal")}
                className="w-full text-xs p-2 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                {t("codex.bodyLabel", "Beschreibung & Steckbrief:")}
              </label>
              <textarea
                value={activeEntry.body}
                onChange={(e) => handleUpdateActive({ body: e.target.value })}
                onBlur={handleBlurField}
                rows={10}
                placeholder={t("codex.bodyPlaceholder", "Hintergrundgeschichte, Aussehen, Persönlichkeit, Eigenheiten...")}
                className="w-full text-xs font-serif leading-relaxed p-3 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:outline-none resize-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
          </div>
        ) : (
          <div className="h-full flex items-center justify-center text-slate-400 dark:text-slate-500 text-xs">
            {t("codex.selectPrompt", "Wähle einen Eintrag aus oder erstelle einen neuen.")}
          </div>
        )}
      </div>
    </div>
  );
};
