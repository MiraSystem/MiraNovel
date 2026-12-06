import React, { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import { useFloating, offset, flip, shift } from "@floating-ui/react";
import type { CodexEntry } from "../../types/codex";
import { EntityCardContent, getCategoryMeta } from "./EntityCardContent";
import { ENTITY_HOVER_CARD_SELECTOR } from "../../hooks/useEntityHover";

interface EntityHoverCardProps {
  isOpen: boolean;
  entry: CodexEntry | null;
  /** Mehrere Kandidaten, wenn der Name mehreren Profilen zugeordnet ist. */
  candidates: CodexEntry[];
  needsChoice: boolean;
  onSelectCandidate: (id: string) => void;
  anchorRect: DOMRect | null;
  onMouseEnter: () => void;
  onMouseLeave: () => void;
}

/**
 * Schwebende Info-Karte für Codex-Einträge im Manuskript.
 * Wird per Portal an `document.body` gerendert, damit sie nicht vom
 * Editor-Overflow abgeschnitten wird. Sie übernimmt niemals den
 * Tastaturfokus; ein Klick auf einen Kandidat wählt ohne Textauswahl.
 */
export const EntityHoverCard: React.FC<EntityHoverCardProps> = ({
  isOpen,
  entry,
  candidates,
  needsChoice,
  onSelectCandidate,
  anchorRect,
  onMouseEnter,
  onMouseLeave,
}) => {
  const { t } = useTranslation();
  const listRef = useRef<HTMLDivElement | null>(null);

  const { refs, floatingStyles } = useFloating({
    open: isOpen,
    placement: "bottom-start",
    strategy: "fixed",
    middleware: [offset(8), flip({ padding: 10 }), shift({ padding: 10 })],
  });

  useEffect(() => {
    if (!isOpen || !anchorRect) {
      refs.setReference(null);
      return;
    }
    refs.setReference({ getBoundingClientRect: () => anchorRect });
  }, [anchorRect, isOpen, refs]);

  if (!isOpen || !anchorRect) return null;
  if (!entry && !needsChoice) return null;
  if (typeof document === "undefined") return null;

  const handleListKeyDown = (event: React.KeyboardEvent) => {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    const buttons = Array.from(
      listRef.current?.querySelectorAll<HTMLButtonElement>("[data-candidate]") ?? []
    );
    if (buttons.length === 0) return;
    event.preventDefault();
    const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
    const next =
      event.key === "ArrowDown"
        ? buttons[(index + 1 + buttons.length) % buttons.length]
        : buttons[(index - 1 + buttons.length) % buttons.length];
    next?.focus();
  };

  const interactive = needsChoice && candidates.length > 1;

  return createPortal(
    <div
      ref={refs.setFloating}
      style={floatingStyles}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      role={interactive ? "dialog" : "tooltip"}
      aria-label={
        interactive
          ? t("editor.entityHover.choose", "Figur oder Ort auswählen")
          : entry?.name
      }
      className={`${ENTITY_HOVER_CARD_SELECTOR} z-[100] w-80 max-w-[calc(100vw-20px)] max-h-96 overflow-y-auto p-3.5 rounded-xl backdrop-blur-md bg-white/95 dark:bg-slate-900/95 border border-slate-200 dark:border-slate-800 shadow-2xl animate-in fade-in zoom-in-95 duration-100`}
    >
      {interactive ? (
        <div
          ref={listRef}
          role="listbox"
          aria-label={t("editor.entityHover.choose", "Figur oder Ort auswählen")}
          onKeyDown={handleListKeyDown}
          className="space-y-1.5"
        >
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            {t("editor.entityHover.chooseHint", "Meinst du:")}
          </p>
          {candidates.map((candidate) => {
            const meta = getCategoryMeta(candidate.category);
            return (
              <button
                key={candidate.id}
                type="button"
                data-candidate
                role="option"
                aria-selected={candidate.id === entry?.id}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => onSelectCandidate(candidate.id)}
                className="w-full text-left px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white/70 dark:bg-slate-800/60 text-xs text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700/70 focus:outline-hidden focus:ring-2 focus:ring-indigo-400/60 flex items-center justify-between gap-2"
              >
                <span className="truncate font-medium">{candidate.name}</span>
                <span className="text-[10px] text-slate-500 dark:text-slate-400 shrink-0">
                  {t(meta.labelKey, meta.labelFallback)}
                </span>
              </button>
            );
          })}
        </div>
      ) : (
        entry && <EntityCardContent entry={entry} />
      )}
    </div>,
    document.body
  );
};
