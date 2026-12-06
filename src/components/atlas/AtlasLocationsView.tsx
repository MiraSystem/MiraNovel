import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { Search, BookOpen, Layers } from "lucide-react";
import { AtlasLocation } from "../../types/atlas";

interface Props {
  locations: AtlasLocation[];
  onOpenLocationInBinder: (id: string) => void;
}

export const AtlasLocationsView: React.FC<Props> = ({
  locations,
  onOpenLocationInBinder,
}) => {
  const { t } = useTranslation();
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(locations[0]?.id || null);

  // Synchronisiere selectedId wenn Orte wechseln oder der erste Ort geladen wird
  React.useEffect(() => {
    if (locations.length > 0 && (!selectedId || !locations.some((l) => l.id === selectedId))) {
      setSelectedId(locations[0].id);
    }
  }, [locations, selectedId]);

  const locMap = new Map(locations.map((l) => [l.id, l.name]));

  const filtered = locations.filter((l) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    const type = (l.locationType || "").toLowerCase();
    return l.name.toLowerCase().includes(q) || type.includes(q);
  });

  const activeLoc = filtered.find((l) => l.id === selectedId) || filtered[0] || null;

  return (
    <div className="flex-1 flex flex-col md:flex-row h-full overflow-hidden">
      {/* Linke Ortsliste */}
      <div className="w-full md:w-72 border-r border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 flex flex-col shrink-0">
        <div className="p-3 border-b border-slate-200 dark:border-neutral-800">
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("atlas.searchLocations", "Orte durchsuchen...")}
              className="w-full pl-8 pr-2 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-neutral-800/60 text-slate-800 dark:text-neutral-200"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {filtered.length === 0 ? (
            <p className="text-center text-xs text-slate-400 py-8">{t("atlas.noLocationsFound", "Keine Schauplätze gefunden.")}</p>
          ) : (
            filtered.map((loc) => {
              const isSelected = loc.id === activeLoc?.id;
              return (
                <button
                  key={loc.id}
                  type="button"
                  onClick={() => setSelectedId(loc.id)}
                  className={`w-full text-left p-2.5 rounded-lg text-xs transition cursor-pointer flex items-center justify-between ${
                    isSelected
                      ? "bg-amber-500/15 text-amber-700 dark:text-amber-300 font-semibold border border-amber-500/30"
                      : "text-slate-700 dark:text-neutral-300 hover:bg-slate-100 dark:hover:bg-neutral-800/60"
                  }`}
                >
                  <div className="truncate">
                    <div className="font-medium truncate">{loc.name}</div>
                    <div className="text-[11px] text-slate-400 truncate">{loc.locationType || "Ort"}</div>
                  </div>
                  <div className="text-[10px] text-slate-400 shrink-0">
                    <span>{loc.sceneIds.length} Sz.</span>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Rechter Ortsdetail-Bereich */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-50/50 dark:bg-neutral-950/40">
        {activeLoc ? (
          <div className="max-w-2xl space-y-5">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-neutral-100 flex items-center gap-2">
                  <span>{activeLoc.name}</span>
                  {activeLoc.locationType && (
                    <span className="text-xs px-2 py-0.5 rounded-full bg-slate-200 dark:bg-neutral-800 text-slate-700 dark:text-neutral-300 font-normal">
                      {activeLoc.locationType}
                    </span>
                  )}
                </h3>
                {activeLoc.parentLocationId && (
                  <p className="text-xs text-slate-500 dark:text-neutral-400 mt-0.5 flex items-center gap-1">
                    <Layers className="w-3.5 h-3.5 text-slate-400" />
                    <span>{t("atlas.parentLocation", "Übergeordneter Ort")}: {locMap.get(activeLoc.parentLocationId) || activeLoc.parentLocationId}</span>
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => onOpenLocationInBinder(activeLoc.id)}
                className="px-3 py-1.5 rounded-md bg-white dark:bg-neutral-800 border border-slate-200 dark:border-neutral-700 text-xs font-medium text-slate-700 dark:text-neutral-200 hover:bg-slate-100 dark:hover:bg-neutral-700/60 transition flex items-center gap-1.5 cursor-pointer shadow-2xs"
              >
                <BookOpen className="w-3.5 h-3.5 text-amber-500" />
                <span>{t("atlas.openEditor", "Im Binder öffnen")}</span>
              </button>
            </div>

            {/* Statistik-Grid */}
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-white dark:bg-neutral-900 border border-slate-200/80 dark:border-neutral-800">
                <span className="text-slate-400 text-[10px] uppercase font-bold block">{t("atlas.scenesCount", "Schauplatz in")}</span>
                <span className="text-base font-bold text-slate-800 dark:text-neutral-200">{activeLoc.sceneIds.length} Szenen</span>
              </div>
              <div className="p-3 rounded-xl bg-white dark:bg-neutral-900 border border-slate-200/80 dark:border-neutral-800">
                <span className="text-slate-400 text-[10px] uppercase font-bold block">{t("atlas.linkedCharacters", "Verknüpfte Figuren")}</span>
                <span className="text-base font-bold text-amber-600 dark:text-amber-400">{activeLoc.characterIds.length}</span>
              </div>
            </div>

            {/* Beschreibung */}
            {activeLoc.description && (
              <div className="p-4 rounded-xl bg-white dark:bg-neutral-900 border border-slate-200/80 dark:border-neutral-800 space-y-1 text-xs">
                <h4 className="font-semibold text-slate-800 dark:text-neutral-200">{t("atlas.description", "Beschreibung")}</h4>
                <p className="text-slate-600 dark:text-neutral-400 leading-relaxed whitespace-pre-wrap">{activeLoc.description}</p>
              </div>
            )}
          </div>
        ) : (
          <div className="text-center py-12 text-slate-400 text-xs">{t("atlas.selectLocationPrompt", "Wähle einen Ort aus der Liste.")}</div>
        )}
      </div>
    </div>
  );
};
