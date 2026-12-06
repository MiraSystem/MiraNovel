import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Sparkles,
  Repeat,
  AlertTriangle,
  Sliders,
  Plus,
  X,
  BookOpen,
  Info,
  Eye,
} from "lucide-react";
import { AppSettings } from "../../types/settings";

interface Props {
  settings: AppSettings;
  onUpdate: (partial: Partial<AppSettings>) => void;
}

export const StyleTab: React.FC<Props> = ({ settings, onUpdate }) => {
  const { t } = useTranslation();
  const [newFiller, setNewFiller] = useState("");

  const currentDistance = settings.repetitionDistance ?? 35;
  const customFillers = settings.customFillerWords || [];

  const handleAddCustomFiller = () => {
    const trimmed = newFiller.trim().toLowerCase();
    if (!trimmed) return;
    if (!customFillers.includes(trimmed)) {
      onUpdate({ customFillerWords: [...customFillers, trimmed] });
    }
    setNewFiller("");
  };

  const handleRemoveCustomFiller = (word: string) => {
    onUpdate({
      customFillerWords: customFillers.filter((w) => w !== word),
    });
  };

  const getDistanceLabel = (dist: number) => {
    if (dist <= 20) return t("settings.style.distLow", "Niedrig (20 Wörter – nur unmittelbare Dopplungen)");
    if (dist <= 35) return t("settings.style.distStd", "Standard (35 Wörter – empfohlen für Romane)");
    if (dist <= 60) return t("settings.style.distHigh", "Hoch (60 Wörter – etwa ein Absatz)");
    return t("settings.style.distStrict", "Streng (80 Wörter – maximale Stil-Schärfe)");
  };

  return (
    <div className="space-y-6 max-w-xl">
      {/* Title */}
      <div>
        <h3 className="text-sm font-semibold text-slate-900 dark:text-neutral-100 mb-1 flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-amber-500" />
          <span>{t("settings.style.title", "Stilanalyse & Sprachästhetik")}</span>
        </h3>
        <p className="text-slate-500 dark:text-neutral-400 text-[11px] mb-4">
          {t(
            "settings.style.desc",
            "Hilft dir, deinen schriftstellerischen Ausdruck zu schärfen, Wortwiederholungen aufzudecken und Füllwörter gezielt zu reduzieren."
          )}
        </p>

        {/* 1. Wortwiederholungen */}
        <div className="p-4 rounded-xl bg-slate-50 dark:bg-neutral-950/60 border border-slate-200 dark:border-neutral-800 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Repeat className="w-4 h-4 text-amber-500" />
              <div>
                <div className="font-medium text-slate-800 dark:text-neutral-200 text-xs">
                  {t("settings.style.repetitions", "Wortwiederholungs-Scanner")}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-neutral-500">
                  {t("settings.style.repetitionsDesc", "Hebt doppelte Sinnwörter im Satzgefüge farblich hervor.")}
                </div>
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.highlightRepetitions}
              onChange={(e) => onUpdate({ highlightRepetitions: e.target.checked })}
              className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
            />
          </div>

          {settings.highlightRepetitions && (
            <div className="pt-3 border-t border-slate-200/60 dark:border-neutral-800/60 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-600 dark:text-neutral-400 flex items-center gap-1.5 font-medium">
                  <Sliders className="w-3.5 h-3.5 text-amber-500" />
                  <span>{t("settings.style.sensitivityLabel", "Prüfdistanz / Empfindlichkeit:")}</span>
                </span>
                <span className="font-mono text-amber-600 dark:text-amber-400 font-bold text-[11px]">
                  {currentDistance} {t("settings.style.words", "Wörter")}
                </span>
              </div>

              <input
                type="range"
                min="15"
                max="80"
                step="5"
                value={currentDistance}
                onChange={(e) => onUpdate({ repetitionDistance: parseInt(e.target.value, 10) || 35 })}
                className="w-full accent-amber-500 cursor-pointer"
              />

              <div className="flex items-center justify-between text-[10px] text-slate-400">
                <span>15 ({t("settings.style.tolerant", "Tolerant")})</span>
                <span className="font-medium text-slate-600 dark:text-neutral-300">
                  {getDistanceLabel(currentDistance)}
                </span>
                <span>80 ({t("settings.style.strict", "Streng")})</span>
              </div>
            </div>
          )}
        </div>

        {/* 2. Füllwörter */}
        <div className="p-4 rounded-xl bg-slate-50 dark:bg-neutral-950/60 border border-slate-200 dark:border-neutral-800 space-y-4 mt-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-500" />
              <div>
                <div className="font-medium text-slate-800 dark:text-neutral-200 text-xs">
                  {t("settings.style.fillers", "Füllwort-Scanner")}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-neutral-500">
                  {t("settings.style.fillersDesc", "Markiert Floskeln, Weichmacher und inhaltsleere Füllwörter.")}
                </div>
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.highlightFillerWords}
              onChange={(e) => onUpdate({ highlightFillerWords: e.target.checked })}
              className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
            />
          </div>

          {settings.highlightFillerWords && (
            <div className="pt-3 border-t border-slate-200/60 dark:border-neutral-800/60 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-600 dark:text-neutral-400 flex items-center gap-1.5 font-medium">
                  <BookOpen className="w-3.5 h-3.5 text-amber-500" />
                  <span>{t("settings.style.customFillersTitle", "Eigene Füllwörter & Ticks hinzufügen:")}</span>
                </span>
                <span className="text-[10px] text-slate-400">
                  {customFillers.length} {t("settings.style.customWords", "benutzerdefiniert")}
                </span>
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={newFiller}
                  onChange={(e) => setNewFiller(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddCustomFiller();
                    }
                  }}
                  placeholder={t("settings.style.customFillerPlaceholder", "z. B. seufzen, nicken, eigentlich...")}
                  className="flex-1 bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-700 rounded-lg px-2.5 py-1 text-xs text-slate-800 dark:text-neutral-200 focus:outline-none focus:border-amber-500"
                />
                <button
                  type="button"
                  onClick={handleAddCustomFiller}
                  className="px-2.5 py-1 bg-amber-600 hover:bg-amber-500 text-neutral-950 font-semibold rounded-lg text-xs flex items-center gap-1 transition cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                  <span>{t("common.add", "Hinzufügen")}</span>
                </button>
              </div>

              {customFillers.length > 0 && (
                <div className="flex flex-wrap gap-1 max-h-24 overflow-y-auto p-2 rounded-lg bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800">
                  {customFillers.map((word) => (
                    <span
                      key={word}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20"
                    >
                      <span>{word}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveCustomFiller(word)}
                        aria-label={`${t("common.remove", "Entfernen")}: ${word}`}
                        className="hover:text-red-500 text-amber-600 dark:text-amber-400 ml-0.5"
                      >
                        <X className="w-2.5 h-2.5" />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              {/* Stil-Tipp Box */}
              <div className="p-2.5 rounded-lg bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-200/60 dark:border-indigo-800/40 text-[10px] text-slate-600 dark:text-slate-300 flex items-start gap-2">
                <Info className="w-3.5 h-3.5 text-indigo-500 shrink-0 mt-0.5" />
                <p>
                  {t(
                    "settings.style.dialogTip",
                    "Schreibtipp: In wörtlicher Rede sind Füllwörter oft lebendig und charakterbildend. Nutze den Scanner vorrangig für Erzähl- und Beschreibungspassagen."
                  )}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* 3. Hover-Infokarten */}
        <div className="p-4 rounded-xl bg-slate-50 dark:bg-neutral-950/60 border border-slate-200 dark:border-neutral-800 space-y-4 mt-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Eye className="w-4 h-4 text-amber-500" />
              <div>
                <div className="font-medium text-slate-800 dark:text-neutral-200 text-xs">
                  {t("settings.style.entityHover", "Hover-Infokarten für Figuren & Orte")}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-neutral-500">
                  {t(
                    "settings.style.entityHoverDesc",
                    "Markiert Namen aus dem Codex im Manuskript und zeigt beim Überfahren eine Kurzinfo."
                  )}
                </div>
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.entityHoverEnabled ?? true}
              onChange={(e) => onUpdate({ entityHoverEnabled: e.target.checked })}
              className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
