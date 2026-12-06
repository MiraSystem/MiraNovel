import React, { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { BinderNode, DocumentMeta, Project } from "../types/project";
import { CodexEntry } from "../types/codex";
import {
  AlignLeft, StickyNote, Tag, CheckCircle2, Globe, User, MapPin, Users, X, Copy, Eraser,
} from "lucide-react";
import { migrateDocumentMeta } from "./intelligence/metaMigration";
import { ContextMenu, type ContextMenuItem } from "./ui/ContextMenu";
import { InspectorDictionary } from "./inspector/InspectorDictionary";

interface InspectorSidebarProps {
  activeNode: BinderNode | null;
  meta: DocumentMeta | null;
  onChangeMeta: (updated: DocumentMeta) => void;
  onUpdateNode: (updatedNode: Partial<BinderNode>) => void;
  project: Project | null;
  currentWords?: number;
  codexEntries?: CodexEntry[];
  dictionaryQuery?: { word: string; timestamp: number } | null;
}

const SUPPORTED_LANGUAGES = [
  { code: "de-DE", label: "Deutsch (de-DE)" },
  { code: "en-US", label: "English (en-US)" },
  { code: "en-GB", label: "English (en-GB)" },
  { code: "tr-TR", label: "Türkçe (tr-TR)" },
  { code: "fr-FR", label: "Français (fr-FR)" },
  { code: "es-ES", label: "Español (es-ES)" },
  { code: "it-IT", label: "Italiano (it-IT)" },
  { code: "nl-NL", label: "Nederlands (nl-NL)" },
  { code: "pl-PL", label: "Polski (pl-PL)" },
  { code: "pt-BR", label: "Português (pt-BR)" },
];

export const InspectorSidebar: React.FC<InspectorSidebarProps> = ({
  activeNode,
  meta,
  onChangeMeta,
  onUpdateNode,
  project,
  codexEntries = [],
  dictionaryQuery,
}) => {
  const { t } = useTranslation();

  // Garantiert immer ein migrationssicheres DocumentMeta-Objekt für den aktiven Knoten
  const effectiveMeta: DocumentMeta = migrateDocumentMeta(meta, activeNode?.id || "", codexEntries);

  // Lokaler State für flüssiges Tippen in den Textfeldern
  const [synopsisText, setSynopsisText] = useState(effectiveMeta.synopsis || "");
  const [notesText, setNotesText] = useState(effectiveMeta.notes || "");
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(null);

  useEffect(() => {
    setSynopsisText(effectiveMeta.synopsis || "");
  }, [activeNode?.id, effectiveMeta.synopsis]);

  useEffect(() => {
    setNotesText(effectiveMeta.notes || "");
  }, [activeNode?.id, effectiveMeta.notes]);

  if (!activeNode) {
    return (
      <aside className="w-72 border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 text-xs text-slate-400 select-none">
        {t("binder.empty", "Kein Element ausgewählt")}
      </aside>
    );
  }

  const activeStatus = project?.statuses.find((s) => s.id === activeNode.statusId);
  const activeLabel = project?.labels.find((l) => l.id === activeNode.labelId);

  const characterEntries = codexEntries.filter((c) => c.category === "character");
  const locationEntries = codexEntries.filter((c) => c.category === "location");

  const handleBlurSynopsis = () => {
    if (synopsisText !== effectiveMeta.synopsis) {
      onChangeMeta({ ...effectiveMeta, synopsis: synopsisText });
    }
  };

  const handleBlurNotes = () => {
    if (notesText !== effectiveMeta.notes) {
      onChangeMeta({ ...effectiveMeta, notes: notesText });
    }
  };

  const currentLanguage =
    effectiveMeta.custom?.language || project?.settings.defaultLanguage || "de-DE";

  const copyToClipboard = (text: string) => navigator.clipboard.writeText(text);

  const createContextItems = (): ContextMenuItem[] => {
    const characterIds = effectiveMeta.characterIds || [];
    const items: ContextMenuItem[] = [];

    const documentInfo = [
      activeNode.title,
      activeStatus ? `Status: ${activeStatus.name}` : null,
      activeLabel ? `Label: ${activeLabel.name}` : null,
      effectiveMeta.pov ? `POV: ${effectiveMeta.pov}` : null,
      effectiveMeta.setting ? `Schauplatz: ${effectiveMeta.setting}` : null,
      synopsisText.trim() ? `Synopsis: ${synopsisText.trim()}` : null,
      notesText.trim() ? `Notizen: ${notesText.trim()}` : null,
    ]
      .filter(Boolean)
      .join("\n");

    items.push(
      {
        id: "copy-document-info",
        label: t("inspector.copyDocumentInfo", "Dokumentinfo kopieren"),
        icon: Copy,
        iconClassName: "text-slate-500",
        onSelect: () => copyToClipboard(documentInfo),
      },
      {
        id: "focus-synopsis",
        label: t("inspector.focusSynopsis", "Synopsis fokussieren"),
        icon: AlignLeft,
        iconClassName: "text-indigo-500",
        onSelect: () => document.getElementById("inspector-synopsis")?.focus(),
      },
      {
        id: "focus-notes",
        label: t("inspector.focusNotes", "Notizen fokussieren"),
        icon: StickyNote,
        iconClassName: "text-amber-500",
        onSelect: () => document.getElementById("inspector-notes")?.focus(),
      }
    );

    if (synopsisText.trim()) {
      items.push({
        id: "copy-synopsis",
        label: t("inspector.copySynopsis", "Synopsis kopieren"),
        icon: Copy,
        iconClassName: "text-indigo-500",
        onSelect: () => copyToClipboard(synopsisText),
      });
    }
    if (notesText.trim()) {
      items.push({
        id: "copy-notes",
        label: t("inspector.copyNotes", "Notizen kopieren"),
        icon: Copy,
        iconClassName: "text-amber-500",
        onSelect: () => copyToClipboard(notesText),
      });
    }

    const metadataItems: ContextMenuItem[] = [];
    if (activeNode.statusId) {
      metadataItems.push({
        id: "clear-status",
        label: t("inspector.clearStatus", "Status entfernen"),
        icon: CheckCircle2,
        iconClassName: "text-indigo-500",
        onSelect: () => onUpdateNode({ statusId: null }),
      });
    }
    if (activeNode.labelId) {
      metadataItems.push({
        id: "clear-label",
        label: t("inspector.clearLabel", "Label entfernen"),
        icon: Tag,
        iconClassName: "text-amber-500",
        onSelect: () => onUpdateNode({ labelId: null }),
      });
    }
    if (effectiveMeta.povCharacterId) {
      metadataItems.push({
        id: "clear-pov",
        label: t("inspector.clearPov", "POV-Figur entfernen"),
        icon: User,
        iconClassName: "text-purple-500",
        onSelect: () =>
          onChangeMeta({
            ...effectiveMeta,
            povCharacterId: undefined,
            pov: undefined,
            custom: { ...(effectiveMeta.custom || {}), pov: "", povCharacterId: "" },
          }),
      });
    }
    if (effectiveMeta.settingLocationId) {
      metadataItems.push({
        id: "clear-location",
        label: t("inspector.clearLocation", "Schauplatz entfernen"),
        icon: MapPin,
        iconClassName: "text-emerald-500",
        onSelect: () =>
          onChangeMeta({
            ...effectiveMeta,
            settingLocationId: undefined,
            setting: undefined,
            custom: { ...(effectiveMeta.custom || {}), setting: "", settingLocationId: "" },
          }),
      });
    }
    if (characterIds.length > 0) {
      metadataItems.push({
        id: "clear-characters",
        label: t("inspector.clearCharacters", "Figuren-Zuordnungen entfernen"),
        icon: Users,
        iconClassName: "text-purple-500",
        onSelect: () =>
          onChangeMeta({
            ...effectiveMeta,
            characterIds: [],
            custom: { ...(effectiveMeta.custom || {}), characterIds: JSON.stringify([]) },
          }),
      });
    }
    if (effectiveMeta.custom?.language) {
      metadataItems.push({
        id: "reset-language",
        label: t("inspector.resetLanguage", "Dokumentsprache zurücksetzen"),
        icon: Eraser,
        iconClassName: "text-sky-500",
        separatorBefore: true,
        onSelect: () =>
          onChangeMeta({
            ...effectiveMeta,
            custom: {
              ...(effectiveMeta.custom || {}),
              language: project?.settings.defaultLanguage || "de-DE",
            },
          }),
      });
    }

    if (metadataItems.length > 0) {
      metadataItems[0] = {
        ...metadataItems[0],
        separatorBefore: items.length > 0,
      };
      items.push(...metadataItems);
    }

    return items;
  };

  const openContextMenu = (event: React.MouseEvent) => {
    const target = event.target as HTMLElement;
    if (target.closest("input, textarea, select, button, a, [contenteditable='true']")) return;
    event.preventDefault();
    setContextMenu({ x: event.clientX, y: event.clientY });
  };

  return (
    <aside
      className="w-72 border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col h-full select-none overflow-y-auto"
      onContextMenu={openContextMenu}
    >
      <div className="p-3 border-b border-slate-200 dark:border-slate-800">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          {t("inspector.title", "Inspektor")}
        </span>
      </div>

      <div className="p-3 space-y-4 text-xs">
        {/* Status & Label Picker */}
        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1">
            <div className="flex items-center justify-between font-medium text-slate-600 dark:text-slate-400">
              <label htmlFor="inspector-status-select" className="flex items-center gap-1 cursor-pointer">
                <CheckCircle2 className="w-3 h-3 text-indigo-500" />
                <span>{t("inspector.status", "Status")}</span>
              </label>
              {activeStatus && (
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0 ring-1 ring-black/15 dark:ring-white/20 shadow-xs"
                  style={{ backgroundColor: activeStatus.color }}
                  title={activeStatus.name}
                />
              )}
            </div>
            <div className="relative flex items-center">
              {activeStatus && (
                <span
                  className="absolute left-2.5 w-2 h-2 rounded-full pointer-events-none ring-1 ring-black/15 dark:ring-white/20"
                  style={{ backgroundColor: activeStatus.color }}
                />
              )}
              <select
                id="inspector-status-select"
                value={activeNode.statusId || ""}
                onChange={(e) => onUpdateNode({ statusId: e.target.value || null })}
                className={`w-full text-xs p-1.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-colors ${
                  activeStatus ? "pl-6" : ""
                }`}
              >
                <option value="">{t("inspector.noStatus", "Kein Status")}</option>
                {project?.statuses.map((st) => (
                  <option key={st.id} value={st.id}>● {st.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between font-medium text-slate-600 dark:text-slate-400">
              <label htmlFor="inspector-label-select" className="flex items-center gap-1 cursor-pointer">
                <Tag className="w-3 h-3 text-amber-500" />
                <span>{t("inspector.label", "Label")}</span>
              </label>
              {activeLabel && (
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0 ring-1 ring-black/15 dark:ring-white/20 shadow-xs"
                  style={{ backgroundColor: activeLabel.color }}
                  title={activeLabel.name}
                />
              )}
            </div>
            <div className="relative flex items-center">
              {activeLabel && (
                <span
                  className="absolute left-2.5 w-2 h-2 rounded-full pointer-events-none ring-1 ring-black/15 dark:ring-white/20"
                  style={{ backgroundColor: activeLabel.color }}
                />
              )}
              <select
                id="inspector-label-select"
                value={activeNode.labelId || ""}
                onChange={(e) => onUpdateNode({ labelId: e.target.value || null })}
                className={`w-full text-xs p-1.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-colors ${
                  activeLabel ? "pl-6" : ""
                }`}
              >
                <option value="">{t("inspector.noLabel", "Kein Label")}</option>
                {project?.labels.map((lbl) => (
                  <option key={lbl.id} value={lbl.id}>● {lbl.name}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Dokumentensprache */}
        <div className="space-y-1">
          <label htmlFor="inspector-language-select" className="flex items-center gap-1 font-medium text-slate-600 dark:text-slate-400">
            <Globe className="w-3 h-3 text-sky-500" />
            <span>{t("inspector.language", "Dokumentsprache")}</span>
          </label>
          <select
            id="inspector-language-select"
            value={currentLanguage}
            onChange={(e) =>
              onChangeMeta({
                ...effectiveMeta,
                custom: { ...(effectiveMeta.custom || {}), language: e.target.value },
              })
            }
            className="w-full text-xs p-1.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          >
            {SUPPORTED_LANGUAGES.map((lang) => (
              <option key={lang.code} value={lang.code}>{lang.label}</option>
            ))}
          </select>
        </div>

        {/* Wörterbuch-Bereich */}
        <InspectorDictionary
          projectLanguage={currentLanguage}
          initialQuery={dictionaryQuery}
        />

        {/* Codex-Integration: POV Figur & Schauplatz & Figuren */}
        {(characterEntries.length > 0 || locationEntries.length > 0) && (
          <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 space-y-2.5">
            <span className="font-semibold text-[11px] text-slate-700 dark:text-slate-300 block">
              {t("inspector.storyBibleLinks", "Story Bible / Codex")}
            </span>

            {/* POV Figur */}
            <div className="space-y-1">
              <label htmlFor="inspector-pov-select" className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                <User className="w-3 h-3 text-purple-500" />
                <span>{t("inspector.povCharacter", "POV-Figur")}</span>
              </label>
              <select
                id="inspector-pov-select"
                value={effectiveMeta.povCharacterId || ""}
                onChange={(e) => {
                  const char = characterEntries.find((c) => c.id === e.target.value);
                  onChangeMeta({
                    ...effectiveMeta,
                    povCharacterId: char?.id || undefined,
                    pov: char?.name || undefined,
                    custom: {
                      ...(effectiveMeta.custom || {}),
                      pov: char?.name || "",
                      povCharacterId: char?.id || "",
                    },
                  });
                }}
                className="w-full text-xs p-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              >
                <option value="">{t("inspector.noPov", "– Keine Angabe –")}</option>
                {characterEntries.map((char) => (
                  <option key={char.id} value={char.id}>{char.name}</option>
                ))}
              </select>
            </div>

            {/* Schauplatz */}
            <div className="space-y-1">
              <label htmlFor="inspector-location-select" className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                <MapPin className="w-3 h-3 text-emerald-500" />
                <span>{t("inspector.location", "Schauplatz")}</span>
              </label>
              <select
                id="inspector-location-select"
                value={effectiveMeta.settingLocationId || ""}
                onChange={(e) => {
                  const loc = locationEntries.find((l) => l.id === e.target.value);
                  onChangeMeta({
                    ...effectiveMeta,
                    settingLocationId: loc?.id || undefined,
                    setting: loc?.name || undefined,
                    custom: {
                      ...(effectiveMeta.custom || {}),
                      setting: loc?.name || "",
                      settingLocationId: loc?.id || "",
                    },
                  });
                }}
                className="w-full text-xs p-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              >
                <option value="">{t("inspector.noLocation", "– Keine Angabe –")}</option>
                {locationEntries.map((loc) => (
                  <option key={loc.id} value={loc.id}>{loc.name}</option>
                ))}
              </select>
            </div>

            {/* Manuell zugeordnete Figuren */}
            {characterEntries.length > 0 && (
              <div className="space-y-1 pt-1 border-t border-slate-200 dark:border-slate-700/60">
                <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                  <span className="flex items-center gap-1">
                    <Users className="w-3 h-3 text-indigo-500" />
                    <span>{t("intelligence.assignedCharacters", "Zugeordnete Figuren")}</span>
                  </span>
                  <span className="text-[10px] text-slate-400">
                    {(effectiveMeta.characterIds || []).length}
                  </span>
                </div>

                {/* Badges der zugeordneten Figuren */}
                <div className="flex flex-wrap gap-1">
                  {(effectiveMeta.characterIds || []).map((charId) => {
                    const char = characterEntries.find((c) => c.id === charId);
                    if (!char) return null;
                    return (
                      <span
                        key={charId}
                        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300 border border-purple-200 dark:border-purple-800"
                      >
                        <span>{char.name}</span>
                        <button
                          type="button"
                          onClick={() => {
                            const updated = (effectiveMeta.characterIds || []).filter((id) => id !== charId);
                            onChangeMeta({
                              ...effectiveMeta,
                              characterIds: updated,
                              custom: {
                                ...(effectiveMeta.custom || {}),
                                characterIds: JSON.stringify(updated),
                              },
                            });
                          }}
                          className="hover:text-rose-600 transition-colors cursor-pointer"
                          title={t("common.remove", "Entfernen")}
                        >
                          <X className="w-2.5 h-2.5" />
                        </button>
                      </span>
                    );
                  })}
                </div>

                {/* Hinzufügen Dropdown */}
                {characterEntries.some((c) => !(effectiveMeta.characterIds || []).includes(c.id)) && (
                  <div className="relative mt-1">
                    <select
                      value=""
                      onChange={(e) => {
                        const newId = e.target.value;
                        if (!newId) return;
                        const updated = [...(effectiveMeta.characterIds || []), newId];
                        onChangeMeta({
                          ...effectiveMeta,
                          characterIds: updated,
                          custom: {
                            ...(effectiveMeta.custom || {}),
                            characterIds: JSON.stringify(updated),
                          },
                        });
                      }}
                      className="w-full text-[11px] p-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 cursor-pointer"
                    >
                      <option value="">+ {t("intelligence.assignCharacter", "Figur zuordnen...")}</option>
                      {characterEntries
                        .filter((c) => !(effectiveMeta.characterIds || []).includes(c.id))
                        .map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                    </select>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Synopsis */}
        <div className="space-y-1">
          <label htmlFor="inspector-synopsis" className="flex items-center gap-1 font-medium text-slate-600 dark:text-slate-400">
            <AlignLeft className="w-3 h-3 text-indigo-500" />
            <span>{t("inspector.synopsis", "Synopsis")}</span>
          </label>
          <textarea
            id="inspector-synopsis"
            value={synopsisText}
            onChange={(e) => {
              setSynopsisText(e.target.value);
              onChangeMeta({ ...effectiveMeta, synopsis: e.target.value });
            }}
            onBlur={handleBlurSynopsis}
            placeholder={t("inspector.synopsisPlaceholder", "Kurze Zusammenfassung der Szene...")}
            rows={3}
            className="w-full text-xs p-2 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500 resize-none"
          />
        </div>

        {/* Notizen */}
        <div className="space-y-1">
          <label htmlFor="inspector-notes" className="flex items-center gap-1 font-medium text-slate-600 dark:text-slate-400">
            <StickyNote className="w-3 h-3 text-amber-500" />
            <span>{t("inspector.notes", "Notizen")}</span>
          </label>
          <textarea
            id="inspector-notes"
            value={notesText}
            onChange={(e) => {
              setNotesText(e.target.value);
              onChangeMeta({ ...effectiveMeta, notes: e.target.value });
            }}
            onBlur={handleBlurNotes}
            placeholder={t("inspector.notesPlaceholder", "Notizen für diese Szene...")}
            rows={3}
            className="w-full text-xs p-2 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500 resize-none"
          />
        </div>
      </div>

      <ContextMenu
        isOpen={Boolean(contextMenu)}
        x={contextMenu?.x ?? 0}
        y={contextMenu?.y ?? 0}
        items={contextMenu ? createContextItems() : []}
        onClose={() => setContextMenu(null)}
        ariaLabel={t("inspector.contextMenu", "Inspektor-Aktionen")}
      />
    </aside>
  );
};
