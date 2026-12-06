import React, { useState, useRef, useEffect, useCallback, useId } from "react";
import { useTranslation } from "react-i18next";
import { Menu, X, ChevronRight } from "lucide-react";
import { MenuActions, MenuState } from "./menuTypes";
import { createMenuDefinition } from "./menuDefinition";
import { SubMenu } from "./SubMenu";

interface MainMenuProps {
  actions: MenuActions;
  state: MenuState;
  currentTheme?: string;
}

export const MainMenu: React.FC<MainMenuProps> = ({ actions, state, currentTheme }) => {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [activeSectionId, setActiveSectionId] = useState<string | null>(null);
  const [focusedSectionIndex, setFocusedSectionIndex] = useState<number>(-1);

  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const sectionRefs = useRef<{ [key: string]: HTMLButtonElement | null }>({});

  const menuListId = useId();

  const sections = createMenuDefinition(t, actions, state, currentTheme);

  const handleCloseAll = useCallback(() => {
    setIsOpen(false);
    setActiveSectionId(null);
    setFocusedSectionIndex(-1);
  }, []);

  const handleSelectAction = useCallback(
    (action?: () => void) => {
      handleCloseAll();
      if (action) {
        window.requestAnimationFrame(() => action());
      }
    },
    [handleCloseAll]
  );

  // Klick außerhalb schließt Menü
  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        handleCloseAll();
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen, handleCloseAll]);

  // Tastaturnavigation auf oberster Menüebene
  useEffect(() => {
    if (!isOpen || activeSectionId) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setFocusedSectionIndex((prev) => (prev + 1) % sections.length);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setFocusedSectionIndex((prev) => (prev <= 0 ? sections.length - 1 : prev - 1));
      } else if (e.key === "ArrowRight" || e.key === "Enter" || e.key === " ") {
        if (focusedSectionIndex >= 0 && focusedSectionIndex < sections.length) {
          e.preventDefault();
          setActiveSectionId(sections[focusedSectionIndex].id);
        }
      } else if (e.key === "Escape") {
        e.preventDefault();
        handleCloseAll();
        buttonRef.current?.focus();
      } else if (e.key === "Tab") {
        handleCloseAll();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, activeSectionId, focusedSectionIndex, sections, handleCloseAll]);

  // Fokus auf aktiven Section-Button setzen
  useEffect(() => {
    if (isOpen && focusedSectionIndex >= 0 && !activeSectionId) {
      const sectionId = sections[focusedSectionIndex]?.id;
      if (sectionId && sectionRefs.current[sectionId]) {
        sectionRefs.current[sectionId]?.focus();
      }
    }
  }, [isOpen, focusedSectionIndex, activeSectionId, sections]);

  const toggleMenu = () => {
    if (isOpen) {
      handleCloseAll();
    } else {
      setIsOpen(true);
      setFocusedSectionIndex(0);
    }
  };

  return (
    <div ref={containerRef} className="relative select-none">
      <button
        ref={buttonRef}
        onClick={toggleMenu}
        aria-label={t("menu.mainMenu", "Hauptmenü")}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-controls={isOpen ? menuListId : undefined}
        className={`p-1.5 rounded-md border transition-colors cursor-pointer flex items-center justify-center outline-none ${
          isOpen
            ? "bg-slate-100 dark:bg-slate-800 border-indigo-500/50 text-indigo-600 dark:text-indigo-400 ring-2 ring-indigo-500/20"
            : "border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
        }`}
        title={t("menu.mainMenu", "Hauptmenü")}
      >
        {isOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
      </button>

      {isOpen && (
        <div
          id={menuListId}
          role="menu"
          aria-label={t("menu.mainMenu", "Hauptmenü")}
          className="absolute left-0 top-full mt-1.5 z-50 min-w-[210px] py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg shadow-2xl backdrop-blur-md max-h-[calc(100vh-4rem)] overflow-y-visible"
        >
          {sections.map((section, idx) => {
            const isSectionActive = activeSectionId === section.id;
            const isFocused = idx === focusedSectionIndex;

            return (
              <div key={section.id} className="relative">
                <button
                  ref={(el) => {
                    sectionRefs.current[section.id] = el;
                  }}
                  role="menuitem"
                  tabIndex={isFocused ? 0 : -1}
                  aria-haspopup="menu"
                  aria-expanded={isSectionActive}
                  onClick={() => setActiveSectionId(isSectionActive ? null : section.id)}
                  onMouseEnter={() => {
                    setFocusedSectionIndex(idx);
                    setActiveSectionId(section.id);
                  }}
                  className={`w-full text-left px-3 py-1.5 text-xs flex items-center justify-between gap-3 transition-colors outline-none cursor-pointer ${
                    isSectionActive || isFocused
                      ? "bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 font-medium"
                      : "text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                  }`}
                >
                  <span className="truncate">{t(section.labelKey)}</span>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                </button>

                <SubMenu
                  items={section.items}
                  isOpen={isSectionActive}
                  onClose={() => {
                    setActiveSectionId(null);
                    sectionRefs.current[section.id]?.focus();
                  }}
                  onSelectAction={handleSelectAction}
                  parentRef={{ current: sectionRefs.current[section.id] }}
                />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
