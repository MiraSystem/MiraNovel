import React, { useRef, useEffect, useState, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { ChevronRight, Check } from "lucide-react";
import { MenuItem } from "./menuTypes";
import { formatShortcut, isMacPlatform } from "./shortcutUtils";

interface SubMenuProps {
  items: MenuItem[];
  isOpen: boolean;
  onClose: () => void;
  onSelectAction: (action?: () => void) => void;
  parentRef: React.RefObject<HTMLButtonElement | HTMLElement | null>;
  level?: number;
}

export const SubMenu: React.FC<SubMenuProps> = ({
  items,
  isOpen,
  onClose,
  onSelectAction,
  parentRef,
  level = 0,
}) => {
  const { t, i18n } = useTranslation();
  const menuRef = useRef<HTMLDivElement>(null);
  const [openLeft, setOpenLeft] = useState(false);
  const [topShift, setTopShift] = useState(0);
  const [focusedIndex, setFocusedIndex] = useState<number>(-1);
  const [activeNestedId, setActiveNestedId] = useState<string | null>(null);
  const nestedButtonRefs = useRef<{ [key: string]: HTMLButtonElement | null }>({});

  const isMac = isMacPlatform();
  const isDe = i18n.language.startsWith("de");

  // Erstes nicht-deaktiviertes Element finden
  const findFirstEnabledIndex = useCallback(() => {
    return items.findIndex((item) => !item.disabled);
  }, [items]);

  // Nächstes nicht-deaktiviertes Element ermitteln (überspringt disabled Einträge)
  const getNextEnabledIndex = useCallback(
    (currentIndex: number, step: 1 | -1): number => {
      if (items.length === 0) return -1;
      let idx = currentIndex >= 0 ? currentIndex : step === 1 ? -1 : items.length;
      for (let i = 0; i < items.length; i++) {
        idx = (idx + step + items.length) % items.length;
        if (!items[idx]?.disabled) {
          return idx;
        }
      }
      return currentIndex;
    },
    [items]
  );

  useEffect(() => {
    if (isOpen && parentRef.current) {
      const rect = parentRef.current.getBoundingClientRect();
      const estimatedWidth = 240;
      const estimatedHeight = Math.min(items.length * 36 + 16, 500);

      // Horizontale Ausrichtung: nach links öffnen, wenn kein Platz nach rechts
      setOpenLeft(rect.right + estimatedWidth > window.innerWidth);

      // Vertikale Ausrichtung: nach oben verschieben, wenn Unterkante den Viewport schneidet
      if (rect.top + estimatedHeight > window.innerHeight) {
        const overflow = rect.top + estimatedHeight - window.innerHeight + 16;
        setTopShift(Math.max(0, overflow));
      } else {
        setTopShift(0);
      }

      setFocusedIndex(findFirstEnabledIndex());
    } else {
      setFocusedIndex(-1);
      setActiveNestedId(null);
      setTopShift(0);
    }
  }, [isOpen, parentRef, items, findFirstEnabledIndex]);

  useEffect(() => {
    if (!isOpen || activeNestedId) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        e.stopPropagation();
        setFocusedIndex((prev) => getNextEnabledIndex(prev, 1));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        e.stopPropagation();
        setFocusedIndex((prev) => getNextEnabledIndex(prev, -1));
      } else if (e.key === "ArrowRight") {
        const item = items[focusedIndex];
        if (item?.items?.length && !item.disabled) {
          e.preventDefault();
          e.stopPropagation();
          setActiveNestedId(item.id);
        }
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        e.stopPropagation();
        onClose();
        (parentRef.current as HTMLElement)?.focus();
      } else if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        onClose();
        (parentRef.current as HTMLElement)?.focus();
      } else if (e.key === "Enter" || e.key === " ") {
        const item = items[focusedIndex];
        if (item?.items?.length && !item.disabled) {
          e.preventDefault();
          e.stopPropagation();
          setActiveNestedId(item.id);
        } else if (item && !item.disabled && item.action) {
          e.preventDefault();
          e.stopPropagation();
          onSelectAction(item.action);
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    isOpen,
    activeNestedId,
    focusedIndex,
    items,
    getNextEnabledIndex,
    onClose,
    onSelectAction,
    parentRef,
  ]);

  if (!isOpen) return null;

  return (
    <div
      ref={menuRef}
      role="menu"
      aria-orientation="vertical"
      style={{
        top: topShift > 0 ? `-${topShift}px` : "0px",
      }}
      className={`absolute z-50 min-w-[240px] max-h-[calc(100vh-2rem)] overflow-y-auto py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg shadow-xl backdrop-blur-md transition-all ${
        openLeft ? "right-full mr-1" : "left-full ml-1"
      }`}
    >
      {items.map((subItem, idx) => {
        const Icon = subItem.icon;
        const label = subItem.labelKey ? t(subItem.labelKey) : subItem.label || "";
        const isFocused = idx === focusedIndex;
        const hasChildren = Boolean(subItem.items && subItem.items.length > 0);
        const isNestedOpen = activeNestedId === subItem.id;
        const itemRole = subItem.role || "menuitem";

        return (
          <React.Fragment key={subItem.id}>
            <div className="relative">
              <button
                ref={(el) => {
                  nestedButtonRefs.current[subItem.id] = el;
                }}
                role={itemRole}
                tabIndex={isFocused ? 0 : -1}
                disabled={subItem.disabled}
                aria-disabled={subItem.disabled}
                aria-haspopup={hasChildren ? "menu" : undefined}
                aria-expanded={hasChildren ? isNestedOpen : undefined}
                aria-checked={subItem.checked}
                onClick={(e) => {
                  e.stopPropagation();
                  if (subItem.disabled) return;
                  if (hasChildren) {
                    setActiveNestedId(isNestedOpen ? null : subItem.id);
                  } else if (subItem.action) {
                    onSelectAction(subItem.action);
                  }
                }}
                onMouseEnter={() => {
                  if (!subItem.disabled) {
                    setFocusedIndex(idx);
                    if (hasChildren) setActiveNestedId(subItem.id);
                    else setActiveNestedId(null);
                  }
                }}
                className={`w-full text-left px-3 py-1.5 text-xs flex items-center justify-between gap-3 transition-colors outline-none ${
                  subItem.disabled
                    ? "opacity-40 cursor-not-allowed text-slate-400 dark:text-slate-600"
                    : isFocused || isNestedOpen
                    ? "bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 font-medium cursor-pointer"
                    : "text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                }`}
              >
                <div className="flex items-center gap-2 truncate">
                  {subItem.checked ? (
                    <Check className="w-3.5 h-3.5 text-primary shrink-0" />
                  ) : (
                    Icon && <Icon className="w-3.5 h-3.5 shrink-0 opacity-80" />
                  )}
                  <span className="truncate">{label}</span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {subItem.shortcut && (
                    <span className="text-[10px] text-slate-400 dark:text-slate-500 font-mono tracking-wider">
                      {formatShortcut(subItem.shortcut, isMac, isDe)}
                    </span>
                  )}
                  {hasChildren && <ChevronRight className="w-3.5 h-3.5 text-slate-400" />}
                </div>
              </button>

              {hasChildren && (
                <SubMenu
                  items={subItem.items!}
                  isOpen={isNestedOpen}
                  onClose={() => {
                    setActiveNestedId(null);
                    nestedButtonRefs.current[subItem.id]?.focus();
                  }}
                  onSelectAction={onSelectAction}
                  parentRef={{ current: nestedButtonRefs.current[subItem.id] }}
                  level={level + 1}
                />
              )}
            </div>
            {subItem.dividerAfter && (
              <div className="my-1 border-b border-slate-200 dark:border-slate-800" />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
};
