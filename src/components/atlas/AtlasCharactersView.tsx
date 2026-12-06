import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { Search, BookOpen } from "lucide-react";
import { AtlasCharacter } from "../../types/atlas";

interface Props {
  characters: AtlasCharacter[];
  onOpenCharacterInBinder: (id: string) => void;
}

export const AtlasCharactersView: React.FC<Props> = ({
  characters,
  onOpenCharacterInBinder,
}) => {
  const { t } = useTranslation();
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(characters[0]?.id || null);

  // Synchronisiere selectedId wenn Figuren wechseln oder die erste Figur geladen wird
  React.useEffect(() => {
    if (characters.length > 0 && (!selectedId || !characters.some((c) => c.id === selectedId))) {
      setSelectedId(characters[0].id);
    }
  }, [characters, selectedId]);

  const filtered = characters.filter((c) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    const role = (c.role || "").toLowerCase();
    return c.name.toLowerCase().includes(q) || role.includes(q) || (c.aliases || []).some((a) => a.toLowerCase().includes(q));
  });

  const activeChar = filtered.find((c) => c.id === selectedId) || filtered[0] || null;

  return (
    <div className="flex-1 flex flex-col md:flex-row h-full overflow-hidden">
      {/* Linke Figurenliste */}
      <div className="w-full md:w-72 border-r border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 flex flex-col shrink-0">
        <div className="p-3 border-b border-slate-200 dark:border-neutral-800">
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("atlas.searchCharacters", "Figuren durchsuchen...")}
              className="w-full pl-8 pr-2 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-neutral-800/60 text-slate-800 dark:text-neutral-200"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {filtered.length === 0 ? (
            <p className="text-center text-xs text-slate-400 py-8">{t("atlas.noCharactersFound", "Keine Figuren gefunden.")}</p>
          ) : (
            filtered.map((char) => {
              const isSelected = char.id === activeChar?.id;
              return (
                <button
                  key={char.id}
                  type="button"
                  onClick={() => setSelectedId(char.id)}
                  className={`w-full text-left p-2.5 rounded-lg text-xs transition cursor-pointer flex items-center justify-between ${
                    isSelected
                      ? "bg-amber-500/15 text-amber-700 dark:text-amber-300 font-semibold border border-amber-500/30"
                      : "text-slate-700 dark:text-neutral-300 hover:bg-slate-100 dark:hover:bg-neutral-800/60"
                  }`}
                >
                  <div className="truncate">
                    <div className="font-medium truncate">{char.name}</div>
                    <div className="text-[11px] text-slate-400 truncate">{char.role || "Figur"}</div>
                  </div>
                  <div className="flex items-center gap-1.5 text-[10px] text-slate-400 shrink-0">
                    <span title="Szenen-Auftritte">{char.sceneIds.length} Sz.</span>
                    {char.povSceneIds.length > 0 && (
                      <span className="text-purple-500 font-bold" title="POV-Szenen">
                        {char.povSceneIds.length} POV
                      </span>
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Rechter Detail-Bereich */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-50/50 dark:bg-neutral-950/40">
        {activeChar ? (
          <div className="max-w-2xl space-y-5">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-neutral-100 flex items-center gap-2">
                  <span>{activeChar.name}</span>
                  {activeChar.role && (
                    <span className="text-xs px-2 py-0.5 rounded-full bg-slate-200 dark:bg-neutral-800 text-slate-700 dark:text-neutral-300 font-normal">
                      {activeChar.role}
                    </span>
                  )}
                </h3>
                {activeChar.aliases.length > 0 && (
                  <p className="text-xs text-slate-500 dark:text-neutral-400 mt-0.5">
                    {t("atlas.aliases", "Decknamen / Alias")}: {activeChar.aliases.join(", ")}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => onOpenCharacterInBinder(activeChar.id)}
                className="px-3 py-1.5 rounded-md bg-white dark:bg-neutral-800 border border-slate-200 dark:border-neutral-700 text-xs font-medium text-slate-700 dark:text-neutral-200 hover:bg-slate-100 dark:hover:bg-neutral-700/60 transition flex items-center gap-1.5 cursor-pointer shadow-2xs"
              >
                <BookOpen className="w-3.5 h-3.5 text-amber-500" />
                <span>{t("atlas.openEditor", "Im Binder öffnen")}</span>
              </button>
            </div>

            {/* Kennzahlen-Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-white dark:bg-neutral-900 border border-slate-200/80 dark:border-neutral-800">
                <span className="text-slate-400 text-[10px] uppercase font-bold block">{t("atlas.scenesCount", "Auftritte")}</span>
                <span className="text-base font-bold text-slate-800 dark:text-neutral-200">{activeChar.sceneIds.length} Szenen</span>
              </div>
              <div className="p-3 rounded-xl bg-white dark:bg-neutral-900 border border-slate-200/80 dark:border-neutral-800">
                <span className="text-slate-400 text-[10px] uppercase font-bold block">{t("atlas.povCount", "POV-Szenen")}</span>
                <span className="text-base font-bold text-purple-600 dark:text-purple-400">{activeChar.povSceneIds.length} Szenen</span>
              </div>
              <div className="p-3 rounded-xl bg-white dark:bg-neutral-900 border border-slate-200/80 dark:border-neutral-800">
                <span className="text-slate-400 text-[10px] uppercase font-bold block">{t("atlas.relationsCount", "Beziehungen")}</span>
                <span className="text-base font-bold text-amber-600 dark:text-amber-400">{activeChar.relationshipIds.length}</span>
              </div>
              <div className="p-3 rounded-xl bg-white dark:bg-neutral-900 border border-slate-200/80 dark:border-neutral-800">
                <span className="text-slate-400 text-[10px] uppercase font-bold block">{t("atlas.status", "Status")}</span>
                <span className="text-sm font-semibold text-slate-800 dark:text-neutral-200">{activeChar.status || "Aktiv"}</span>              </div>
            </div>

            {/* Beschreibung & Motivation */}
            {activeChar.description && (
              <div className="p-4 rounded-xl bg-white dark:bg-neutral-900 border border-slate-200/80 dark:border-neutral-800 space-y-1 text-xs">
                <h4 className="font-semibold text-slate-800 dark:text-neutral-200">{t("atlas.description", "Beschreibung")}</h4>
                <p className="text-slate-600 dark:text-neutral-400 leading-relaxed whitespace-pre-wrap">{activeChar.description}</p>
              </div>
            )}
          </div>
        ) : (
          <div className="text-center py-12 text-slate-400 text-xs">{t("atlas.selectCharacterPrompt", "Wähle eine Figur aus der Liste.")}</div>
        )}
      </div>
    </div>
  );
};
