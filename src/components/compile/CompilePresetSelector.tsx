/**
 * CompilePresetSelector.tsx
 *
 * Komponente zur Auswahl des Kompilierungs-Presets (Format) mit
 * voller Pfeiltasten-Navigation (Roving Tabindex) und Barrierefreiheit.
 */

import React, { useRef } from "react";
import { useTranslation } from "react-i18next";
import { CompilePreset } from "../../types/compile";
import { COMPILE_PRESETS, PresetDefinition, getPresetTag } from "./compilePresets";

interface Props {
  preset: CompilePreset;
  onChange: (preset: CompilePreset) => void;
}

export const CompilePresetSelector: React.FC<Props> = ({ preset, onChange }) => {
  const { t } = useTranslation();
  const buttonRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const selectedIndex = COMPILE_PRESETS.findIndex((p) => p.id === preset);

  const handleKeyDown = (e: React.KeyboardEvent, index: number) => {
    let nextIndex = index;
    const count = COMPILE_PRESETS.length;

    switch (e.key) {
      case "ArrowRight":
      case "ArrowDown":
        e.preventDefault();
        nextIndex = (index + 1) % count;
        break;
      case "ArrowLeft":
      case "ArrowUp":
        e.preventDefault();
        nextIndex = (index - 1 + count) % count;
        break;
      case "Home":
        e.preventDefault();
        nextIndex = 0;
        break;
      case "End":
        e.preventDefault();
        nextIndex = count - 1;
        break;
      default:
        return;
    }

    const nextPreset = COMPILE_PRESETS[nextIndex];
    if (nextPreset) {
      onChange(nextPreset.id);
      buttonRefs.current[nextIndex]?.focus();
    }
  };

  return (
    <div
      role="radiogroup"
      aria-label={t("compile.formatAndPreset", "Ausgabeformat & Preset")}
      className="grid grid-cols-2 gap-3"
    >
      {COMPILE_PRESETS.map((p: PresetDefinition, idx: number) => {
        const Icon = p.icon;
        const isSelected = preset === p.id;
        // Ist das aktuelle Preset nicht in der Liste, bekommt das erste tabIndex=0
        const isFocusable = isSelected || (selectedIndex < 0 && idx === 0);
        const title = t(p.titleKey, p.defaultTitle);
        const description = t(p.descKey, p.defaultDesc);
        const tag = getPresetTag(p);
        const isLastOdd = idx === COMPILE_PRESETS.length - 1 && COMPILE_PRESETS.length % 2 !== 0;

        return (
          <button
            key={p.id}
            ref={(el) => {
              buttonRefs.current[idx] = el;
            }}
            type="button"
            role="radio"
            aria-checked={isSelected}
            tabIndex={isFocusable ? 0 : -1}
            onClick={() => onChange(p.id)}
            onKeyDown={(e) => handleKeyDown(e, idx)}
            className={`p-3 rounded-lg border text-left transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
              isSelected
                ? "border-primary bg-primary/10 ring-1 ring-primary shadow-xs"
                : "border-border/60 hover:border-border hover:bg-muted/40"
            } ${isLastOdd ? "col-span-2" : ""}`}
          >
            <div className="flex items-center justify-between mb-1.5">
              <div className="flex items-center space-x-2">
                <Icon className={`w-4 h-4 ${isSelected ? "text-primary" : "text-muted-foreground"}`} />
                <span className="font-semibold text-xs text-foreground">{title}</span>
              </div>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground font-mono">
                {tag}
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground line-clamp-2 leading-tight">
              {description}
            </p>
          </button>
        );
      })}
    </div>
  );
};
