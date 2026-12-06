import React, { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Share2, ArrowRight, Trash2, Edit2, AlertCircle } from "lucide-react";
import { AtlasCharacter, AtlasRelationship } from "../../types/atlas";
import { getRelationColor } from "./atlasViewTypes";

interface Props {
  characters: AtlasCharacter[];
  relationships: AtlasRelationship[];
  onSelectCharacter: (id: string) => void;
  onEditRelationship: (rel: AtlasRelationship) => void;
  onDeleteRelationship: (id: string) => void;
}

export const AtlasRelationsGraph: React.FC<Props> = ({
  characters,
  relationships,
  onSelectCharacter,
  onEditRelationship,
  onDeleteRelationship,
}) => {
  const { t } = useTranslation();
  const [selectedRelId, setSelectedRelId] = useState<string | null>(null);
  const [filterCharId, setFilterCharId] = useState<string>("all");

  const charMap = useMemo(() => new Map(characters.map((c) => [c.id, c.name])), [characters]);

  const visibleRels = useMemo(() => {
    if (filterCharId === "all") return relationships;
    return relationships.filter(
      (r) => r.sourceCharacterId === filterCharId || r.targetCharacterId === filterCharId
    );
  }, [relationships, filterCharId]);

  const activeRel = relationships.find((r) => r.id === selectedRelId);

  // Verwaiste Beziehungen erkennen (Endpunkte fehlen in Figurenliste)
  const orphanRels = useMemo(() => {
    return visibleRels.filter(
      (r) => !charMap.has(r.sourceCharacterId) || !charMap.has(r.targetCharacterId)
    );
  }, [visibleRels, charMap]);

  // Einfaches Kreis-Layout für die Knoten
  const nodes = useMemo(() => {
    const list = characters.filter((c) => {
      if (filterCharId !== "all") {
        return c.id === filterCharId || visibleRels.some((r) => r.sourceCharacterId === c.id || r.targetCharacterId === c.id);
      }
      return true;
    });

    const count = list.length;
    const cx = 350;
    const cy = 250;
    const radius = Math.min(220, Math.max(120, count * 22));

    return list.map((char, index) => {
      const angle = (index / (count || 1)) * 2 * Math.PI - Math.PI / 2;
      return {
        ...char,
        x: cx + radius * Math.cos(angle),
        y: cy + radius * Math.sin(angle),
      };
    });
  }, [characters, filterCharId, visibleRels]);

  const nodeMap = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);

  return (
    <div className="flex-1 flex flex-col md:flex-row h-full overflow-hidden">
      {/* Visualisierungs-Leinwand */}
      <div className="flex-1 flex flex-col h-full bg-slate-50/50 dark:bg-neutral-950/40 relative overflow-hidden">
        {/* Filterleiste */}
        <div className="p-3 border-b border-slate-200/80 dark:border-neutral-800 flex items-center justify-between text-xs bg-white/70 dark:bg-neutral-900/60 backdrop-blur-xs">
          <div className="flex items-center gap-2">
            <Share2 className="w-4 h-4 text-amber-500" />
            <span className="font-semibold text-slate-800 dark:text-neutral-200">{t("atlas.relationshipGraph", "Interaktives Beziehungsnetz")}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-slate-500 text-[11px]">{t("atlas.focusCharacter", "Figur fokussieren:")}</span>
            <select
              value={filterCharId}
              onChange={(e) => setFilterCharId(e.target.value)}
              className="px-2 py-1 rounded border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs"
            >
              <option value="all">{t("common.all", "Alle Figuren")}</option>
              {characters.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
        </div>

        {/* SVG Netzwerk */}
        <div className="flex-1 overflow-auto flex items-center justify-center p-4">
          {characters.length === 0 ? (
            <div className="text-center text-slate-400 text-xs py-12">
              <Share2 className="w-8 h-8 mx-auto mb-2 opacity-30 text-amber-500" />
              <p>{t("atlas.noCharactersForRelations", "Noch keine Figuren im Projekt angelegt.")}</p>
            </div>
          ) : (
            <svg viewBox="0 0 700 500" className="w-full max-w-2xl h-auto select-none">
              <defs>
                <marker id="arrow" viewBox="0 0 10 10" refX="22" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                  <path d="M 0 0 L 10 5 L 0 10 z" fill="#94a3b8" />
                </marker>
              </defs>

              {/* Kanten (Beziehungen) */}
              {visibleRels.map((rel) => {
                const s = nodeMap.get(rel.sourceCharacterId);
                const tNode = nodeMap.get(rel.targetCharacterId);
                if (!s || !tNode) return null;
                const isSelected = rel.id === selectedRelId;
                const color = rel.color || getRelationColor(rel.relationType);

                return (
                  <g key={rel.id} className="cursor-pointer" onClick={() => setSelectedRelId(rel.id)}>
                    <line
                      x1={s.x} y1={s.y} x2={tNode.x} y2={tNode.y} stroke={color}
                      strokeWidth={isSelected ? 3.5 : 2}
                      strokeDasharray={rel.directed ? undefined : "4 2"}
                      markerEnd={rel.directed ? "url(#arrow)" : undefined}
                      className="transition-all hover:opacity-100 opacity-80"
                    />
                    <text
                      x={(s.x + tNode.x) / 2} y={(s.y + tNode.y) / 2 - 5}
                      fill={color} fontSize="10" textAnchor="middle" className="font-medium bg-white dark:bg-neutral-900"
                    >
                      {rel.relationType}
                    </text>
                  </g>
                );
              })}

              {/* Knoten (Figuren) */}
              {nodes.map((node) => (
                <g
                  key={node.id}
                  transform={`translate(${node.x}, ${node.y})`}
                  className="cursor-pointer"
                  onClick={() => onSelectCharacter(node.id)}
                >
                  <circle r="18" className="fill-white dark:fill-neutral-900 stroke-amber-500 hover:stroke-amber-400 stroke-2 drop-shadow-xs transition" />
                  <text textAnchor="middle" dy="4" fontSize="11" className="font-bold fill-slate-800 dark:fill-neutral-100 pointer-events-none">
                    {node.name.slice(0, 2).toUpperCase()}
                  </text>
                  <text textAnchor="middle" dy="32" fontSize="11" className="font-medium fill-slate-700 dark:fill-neutral-300 pointer-events-none">
                    {node.name}
                  </text>
                </g>
              ))}
            </svg>
          )}
        </div>
      </div>

      {/* Seitenleiste: Beziehungsliste & Details */}
      <div className="w-full md:w-80 border-t md:border-t-0 md:border-l border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 flex flex-col gap-3 overflow-y-auto shrink-0">
        <h4 className="text-xs font-bold text-slate-800 dark:text-neutral-200 flex items-center justify-between">
          <span>{t("atlas.relationsList", "Verbindungen")} ({visibleRels.length})</span>
        </h4>

        {orphanRels.length > 0 && (
          <div className="p-2.5 rounded-lg border border-red-500/30 bg-red-500/10 space-y-1 text-xs text-red-600 dark:text-red-400">
            <div className="flex items-center gap-1.5 font-semibold">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{orphanRels.length} {t("atlas.orphanRelations", "verwaiste Beziehung(en)")}</span>
            </div>
            <p className="text-[11px] leading-tight opacity-90">
              {t("atlas.orphanRelationsDesc", "Einige Beziehungen verweisen auf gelöschte oder nicht vorhandene Figuren.")}
            </p>
          </div>
        )}

        {activeRel && (
          <div className="p-3 rounded-lg border border-amber-500/30 bg-amber-500/5 space-y-2 text-xs animate-in fade-in">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-amber-700 dark:text-amber-400">{activeRel.relationType}</span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onEditRelationship(activeRel)}
                  aria-label={t("common.edit", "Bearbeiten")}
                  className="p-1 text-slate-500 hover:text-amber-600 rounded"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteRelationship(activeRel.id)}
                  aria-label={t("common.delete", "Löschen")}
                  className="p-1 text-slate-500 hover:text-red-500 rounded"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            <div className="flex items-center gap-1.5 text-slate-700 dark:text-neutral-300 font-medium">
              <span>{charMap.get(activeRel.sourceCharacterId) || activeRel.sourceCharacterId}</span>
              <ArrowRight className="w-3 h-3 text-slate-400" />
              <span>{charMap.get(activeRel.targetCharacterId) || activeRel.targetCharacterId}</span>
            </div>
            {activeRel.description && (
              <p className="text-[11px] text-slate-500 dark:text-neutral-400 italic">{activeRel.description}</p>
            )}
            <div className="text-[10px] text-slate-400 flex items-center gap-2 pt-1 border-t border-amber-500/20">
              <span>{activeRel.directed ? t("atlas.directed", "Gerichtet") : t("atlas.undirected", "Ungerichtet (beidseitig)")}</span>
            </div>
          </div>
        )}

        <div className="flex-1 space-y-1.5 overflow-y-auto">
          {visibleRels.length === 0 ? (
            <p className="text-[11px] text-slate-400 text-center py-6">{t("atlas.noRelations", "Keine Beziehungen vorhanden.")}</p>
          ) : (
            visibleRels.map((rel) => {
              const isSelected = rel.id === selectedRelId;
              const color = rel.color || getRelationColor(rel.relationType);
              return (
                <div
                  key={rel.id}
                  onClick={() => setSelectedRelId(rel.id)}
                  className={`p-2 rounded-lg border text-xs cursor-pointer transition flex items-center justify-between ${
                    isSelected
                      ? "border-amber-500 bg-amber-500/10 shadow-2xs"
                      : "border-slate-200/80 dark:border-neutral-800 hover:bg-slate-50 dark:hover:bg-neutral-800/40"
                  }`}
                >
                  <div className="space-y-0.5 truncate">
                    <div className="flex items-center gap-1.5 font-medium text-slate-800 dark:text-neutral-200">
                      <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: color }} />
                      <span className="truncate">{charMap.get(rel.sourceCharacterId) || "Figur 1"}</span>
                      <span className="text-slate-400 text-[10px]">↔</span>
                      <span className="truncate">{charMap.get(rel.targetCharacterId) || "Figur 2"}</span>
                    </div>
                    <div className="text-[11px] text-slate-500 pl-3.5 truncate">{rel.relationType}</div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
