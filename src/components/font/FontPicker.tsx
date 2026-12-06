import React, { useState, useRef, useEffect, useMemo, useCallback } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import { Type, Search, Check, ChevronDown, X } from "lucide-react";
import { getFontFamilyWithFallback } from "../../utils/fontUtils";

interface FontPickerProps {
  currentFont: string;
  fonts: string[];
  onChangeFont?: (font: string) => void;
}

const ITEM_HEIGHT = 52; // Höhe eines Schriftart-Eintrags in Pixeln
const VISIBLE_ITEMS = 6; // Ungefähre Anzahl gleichzeitig sichtbarer Zeilen

export const FontPicker: React.FC<FontPickerProps> = ({
  currentFont,
  fonts,
  onChangeFont,
}) => {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [highlightIndex, setHighlightIndex] = useState(0);
  const [scrollTop, setScrollTop] = useState(0);
  const [coords, setCoords] = useState<{ top: number; left: number } | null>(null);

  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  // Filtere störende System-/Symbol-Schriften aus
  const cleanFonts = useMemo(() => {
    return Array.from(
      new Set(
        fonts.filter(
          (f) => !f.startsWith("@") && !/^(webdings|wingdings|marlett|symbol)/i.test(f)
        )
      )
    );
  }, [fonts]);

  const filteredFonts = useMemo(() => {
    if (!search.trim()) return cleanFonts;
    const q = search.toLowerCase();
    return cleanFonts.filter((f) => f.toLowerCase().includes(q));
  }, [cleanFonts, search]);

  const updatePosition = useCallback(() => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const width = 320;
    const height = 350;

    // Horizontale Platzierung innerhalb des Viewports halten
    const left = Math.max(8, Math.min(rect.left, window.innerWidth - width - 12));

    // Vertikale Platzierung: unterhalb öffnen, wenn Platz da ist, sonst oberhalb
    let top = rect.bottom + 6;
    if (top + height > window.innerHeight && rect.top > height + 20) {
      top = rect.top - height - 6;
    }
    setCoords({ top, left });
  }, []);

  const handleToggle = () => {
    if (!isOpen) updatePosition();
    setIsOpen(!isOpen);
  };

  const scrollToItem = (idx: number) => {
    if (!listRef.current) return;
    const itemTop = idx * ITEM_HEIGHT;
    const itemBottom = itemTop + ITEM_HEIGHT;
    const containerTop = listRef.current.scrollTop;
    const containerBottom = containerTop + listRef.current.clientHeight;

    if (itemTop < containerTop) {
      listRef.current.scrollTop = itemTop;
    } else if (itemBottom > containerBottom) {
      listRef.current.scrollTop = itemBottom - listRef.current.clientHeight;
    }
  };

  useEffect(() => {
    if (isOpen) {
      updatePosition();
      const focusTimer = setTimeout(() => searchInputRef.current?.focus(), 30);
      const activeIdx = filteredFonts.indexOf(currentFont);
      const idx = activeIdx >= 0 ? activeIdx : 0;
      setHighlightIndex(idx);
      const scrollTimer = setTimeout(() => scrollToItem(idx), 50);

      return () => {
        clearTimeout(focusTimer);
        clearTimeout(scrollTimer);
      };
    } else {
      setSearch("");
      setScrollTop(0);
    }
  }, [isOpen, currentFont, filteredFonts, updatePosition]);

  useEffect(() => {
    setHighlightIndex(0);
    if (listRef.current) {
      listRef.current.scrollTop = 0;
    }
  }, [search]);

  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (triggerRef.current?.contains(target) || popoverRef.current?.contains(target)) return;
      setIsOpen(false);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsOpen(false);
        triggerRef.current?.focus();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setHighlightIndex((prev) => {
          const next = prev < filteredFonts.length - 1 ? prev + 1 : prev;
          scrollToItem(next);
          return next;
        });
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setHighlightIndex((prev) => {
          const next = prev > 0 ? prev - 1 : prev;
          scrollToItem(next);
          return next;
        });
      } else if (e.key === "PageDown") {
        e.preventDefault();
        setHighlightIndex((prev) => {
          const next = Math.min(filteredFonts.length - 1, prev + VISIBLE_ITEMS);
          scrollToItem(next);
          return next;
        });
      } else if (e.key === "PageUp") {
        e.preventDefault();
        setHighlightIndex((prev) => {
          const next = Math.max(0, prev - VISIBLE_ITEMS);
          scrollToItem(next);
          return next;
        });
      } else if (e.key === "Home") {
        e.preventDefault();
        setHighlightIndex(0);
        scrollToItem(0);
      } else if (e.key === "End") {
        e.preventDefault();
        const last = Math.max(0, filteredFonts.length - 1);
        setHighlightIndex(last);
        scrollToItem(last);
      } else if (e.key === "Enter" && filteredFonts[highlightIndex]) {
        e.preventDefault();
        handleSelect(filteredFonts[highlightIndex]);
      }
    };

    const handleWindowChange = () => updatePosition();

    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("resize", handleWindowChange);
    window.addEventListener("scroll", handleWindowChange, true);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("resize", handleWindowChange);
      window.removeEventListener("scroll", handleWindowChange, true);
    };
  }, [isOpen, filteredFonts, highlightIndex, updatePosition]);

  const handleSelect = (font: string) => {
    onChangeFont?.(font);
    setIsOpen(false);
    triggerRef.current?.focus();
  };

  // Virtualisierung / Windowing Berechnung
  const totalCount = filteredFonts.length;
  const startIndex = Math.max(0, Math.floor(scrollTop / ITEM_HEIGHT) - 2);
  const endIndex = Math.min(totalCount, startIndex + VISIBLE_ITEMS + 6);
  const visibleSlice = filteredFonts.slice(startIndex, endIndex);

  const paddingTop = startIndex * ITEM_HEIGHT;
  const paddingBottom = Math.max(0, (totalCount - endIndex) * ITEM_HEIGHT);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onClick={handleToggle}
        className="flex items-center gap-1.5 h-9 px-2.5 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-500/10 dark:hover:bg-white/10 active:scale-[0.96] transition-all border border-slate-200/80 dark:border-slate-700/80 cursor-pointer max-w-[170px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/70 focus-visible:ring-offset-1 dark:focus-visible:ring-offset-slate-900"
        title={t("font.pickerTitle", "Schriftart auswählen & vorschauen")}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        style={{ fontFamily: getFontFamilyWithFallback(currentFont) }}
      >
        <Type className="w-4 h-4 text-slate-400 shrink-0" strokeWidth={1.75} />
        <span className="truncate">{currentFont || "Georgia"}</span>
        <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0 ml-auto" />
      </button>

      {isOpen && coords && typeof document !== "undefined" && createPortal(
        <div
          ref={popoverRef}
          role="listbox"
          aria-label={t("font.pickerTitle", "Schriftart auswählen & vorschauen")}
          style={{
            position: "fixed",
            top: coords.top,
            left: coords.left,
            zIndex: 9999,
            width: "20rem",
          }}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-2xl overflow-hidden flex flex-col select-none animate-in fade-in duration-100"
        >
          {/* Suchleiste */}
          <div className="p-2.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70">
            <div className="relative flex items-center">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="text"
                placeholder={t("font.searchPlaceholder", "Schriftart suchen...")}
                value={search}
                spellCheck={false}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-8 pr-7 py-1 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="absolute right-1.5 p-0.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                  aria-label={t("common.clear", "Löschen")}
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
            <div className="flex items-center justify-between mt-1 px-1 text-[10px] text-slate-400">
              <span>
                {t("font.fontsAvailable", "{{count}} Schriften verfügbar", { count: totalCount })}
              </span>
              <span>{t("font.escToClose", "ESC zum Schließen")}</span>
            </div>
          </div>

          {/* Virtualisierte, scrollbare Liste */}
          <div
            ref={listRef}
            onScroll={(e) => setScrollTop((e.target as HTMLElement).scrollTop)}
            className="max-h-72 overflow-y-auto p-1 divide-y divide-slate-100 dark:divide-slate-800/40"
            style={{ minHeight: "180px" }}
          >
            {totalCount === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400">
                {t("font.noFontFound", "Keine Schriftart für „{{query}}“ gefunden.", { query: search })}
              </div>
            ) : (
              <div style={{ paddingTop: `${paddingTop}px`, paddingBottom: `${paddingBottom}px` }}>
                {visibleSlice.map((font, sliceIdx) => {
                  const actualIdx = startIndex + sliceIdx;
                  const isSelected = font === currentFont;
                  const isHighlighted = actualIdx === highlightIndex;
                  const fontCss = getFontFamilyWithFallback(font);

                  return (
                    <button
                      key={font}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => handleSelect(font)}
                      style={{ height: `${ITEM_HEIGHT}px` }}
                      className={`w-full text-left px-3 py-1.5 rounded-lg transition-colors flex items-center justify-between group cursor-pointer ${
                        isSelected
                          ? "bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-300 font-semibold"
                          : isHighlighted
                          ? "bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                          : "text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/50"
                      }`}
                    >
                      <div className="min-w-0 flex-1 pr-2">
                        <div className="text-sm truncate" style={{ fontFamily: fontCss }}>
                          {font}
                        </div>
                        <div
                          className="text-[11px] text-slate-400 dark:text-slate-500 truncate mt-0.5"
                          style={{ fontFamily: fontCss }}
                        >
                          {t("font.sampleText", "Franz jagt im Taxi quer durch Bayern • 123")}
                        </div>
                      </div>
                      {isSelected && (
                        <Check className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0 ml-1" />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>,
        document.body
      )}
    </>
  );
};
