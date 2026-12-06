import React from "react";
import { useTranslation } from "react-i18next";
import { Clock, Navigation, Calendar, Flag, User, MapPin } from "lucide-react";
import { AtlasCharacter, AtlasLocation, AtlasTimeline } from "../../types/atlas";

interface Props {
  timeline: AtlasTimeline;
  characters?: AtlasCharacter[];
  locations?: AtlasLocation[];
  onOpenScene: (sceneId: string) => void;
}

export const AtlasTimelineView: React.FC<Props> = ({
  timeline,
  characters = [],
  locations = [],
  onOpenScene,
}) => {
  const { t } = useTranslation();
  const entries = timeline.entries || [];
  const locMap = new Map(locations.map((l) => [l.id, l.name]));
  const charMap = new Map(characters.map((c) => [c.id, c.name]));

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-50/50 dark:bg-neutral-950/40">
      <div className="max-w-3xl mx-auto space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-amber-500" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-neutral-100">
              {t("atlas.chronology", "Handlungs-Chronologie & Bewegung")}
            </h3>
          </div>
          <span className="text-xs text-slate-400">
            {entries.length} {t("atlas.entries", "Einträge")}
            {timeline.unplacedCount > 0 && ` (${timeline.unplacedCount} ohne Zeit)`}
          </span>
        </div>

        {entries.length === 0 ? (
          <div className="text-center py-12 text-slate-400 text-xs bg-white dark:bg-neutral-900 rounded-xl border border-slate-200 dark:border-neutral-800">
            <Clock className="w-8 h-8 mx-auto mb-2 opacity-30 text-amber-500" />
            <p>{t("atlas.noTimelineEntries", "Noch keine Szenen oder Ereignisse mit Zeitangaben vorhanden.")}</p>
          </div>
        ) : (
          <div className="relative border-l-2 border-amber-500/30 ml-4 space-y-6 py-2">
            {entries.map((entry) => {
              const isScene = entry.kind === "scene";
              const isMovement = entry.kind === "movement";
              const timeLabel = entry.time.label || (entry.time.date ? `${entry.time.date} ${entry.time.time || ""}` : entry.time.day ? `Tag ${entry.time.day}` : "Unbekannte Zeit");

              return (
                <div key={entry.id} className="relative pl-6">
                  {/* Kreis auf Zeitachse */}
                  <span className={`absolute -left-[9px] top-1.5 w-4 h-4 rounded-full border-2 bg-white dark:bg-neutral-900 flex items-center justify-center ${
                    isScene
                      ? "border-amber-500 text-amber-500"
                      : isMovement
                      ? "border-sky-500 text-sky-500"
                      : "border-purple-500 text-purple-500"
                  }`}>
                    <span className="w-1.5 h-1.5 rounded-full bg-current" />
                  </span>

                  {/* Karte */}
                  <div
                    onClick={() => entry.sceneId && onOpenScene(entry.sceneId)}
                    className={`p-3.5 rounded-xl border bg-white dark:bg-neutral-900 shadow-2xs space-y-1.5 text-xs transition ${
                      entry.sceneId ? "cursor-pointer hover:border-amber-500/60" : ""
                    } border-slate-200/80 dark:border-neutral-800`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 font-semibold text-slate-800 dark:text-neutral-100">
                        {isScene && <Calendar className="w-3.5 h-3.5 text-amber-500" />}
                        {isMovement && <Navigation className="w-3.5 h-3.5 text-sky-500" />}
                        {!isScene && !isMovement && <Flag className="w-3.5 h-3.5 text-purple-500" />}
                        <span>{entry.title}</span>
                      </div>
                      <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-100 dark:bg-neutral-800 text-slate-600 dark:text-neutral-400">
                        {timeLabel}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 dark:text-neutral-400 pt-1">
                      {entry.characterIds.length > 0 && (
                        <span className="flex items-center gap-1">
                          <User className="w-3 h-3 text-slate-400" />
                          <span>
                            {entry.characterIds.length === 1
                              ? (charMap.get(entry.characterIds[0]) || "1 Figur")
                              : `${entry.characterIds.map((cid) => charMap.get(cid) || cid).join(", ")}`}
                          </span>
                        </span>
                      )}
                      {entry.locationId && (
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-slate-400" />
                          <span>{locMap.get(entry.locationId) || entry.locationId}</span>
                        </span>
                      )}
                      {isScene && (
                        <span className="text-amber-600 dark:text-amber-400 text-[10px] ml-auto">
                          {t("atlas.clickToOpenScene", "Klicken zum Öffnen")} →
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
