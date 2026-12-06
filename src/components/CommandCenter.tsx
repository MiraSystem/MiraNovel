import React, { useState, useEffect, useMemo, useRef } from "react";
import { useTranslation } from "react-i18next";
import {
  Search,
  FileText,
  Folder,
  BookOpen,
  LayoutGrid,
  List,
  Bookmark,
  Calendar,
  LayoutDashboard,
  BrainCircuit,
  Printer,
  History,
  Timer,
  Coins,
  BookMarked,
  Plus,
  FileUp,
  Settings,
  Palette,
  Sun,
  HelpCircle,
  MessageSquare,
  Info,
} from "lucide-react";
import { BinderNode } from "../types/project";
import { isChapterNode, isSceneNode } from "../utils/binderOperations";
import { ViewMode } from "../types/viewMode";

interface CommandItem {
  id: string;
  title: string;
  category: "views" | "actions" | "docs";
  icon: React.ReactNode;
  action: () => void;
}

interface CommandCenterProps {
  isOpen: boolean;
  onClose: () => void;
  nodes: BinderNode[];
  onSelectNode: (nodeId: string) => void;
  onChangeViewMode: (mode: ViewMode) => void;
  onAddText: () => void;
  onAddFolder: () => void;
  onOpenCompile?: () => void;
  onOpenSnapshot?: () => void;
  onOpenSearch?: () => void;
  onOpenStats?: () => void;
  onOpenRoyalty?: () => void;
  onOpenCover?: () => void;
  onOpenPrint?: () => void;
  onOpenBetaFeedback?: () => void;
  onOpenScrivener?: () => void;
  onOpenSettings?: () => void;
  onOpenThemeModal?: () => void;
  onToggleThemeMode?: () => void;
  onOpenHelp?: () => void;
  onOpenAbout?: () => void;
}

export const CommandCenter: React.FC<CommandCenterProps> = ({
  isOpen,
  onClose,
  nodes,
  onSelectNode,
  onChangeViewMode,
  onAddText,
  onAddFolder,
  onOpenCompile,
  onOpenSnapshot,
  onOpenSearch,
  onOpenStats,
  onOpenRoyalty,
  onOpenCover,
  onOpenPrint,
  onOpenBetaFeedback,
  onOpenScrivener,
  onOpenSettings,
  onOpenThemeModal,
  onToggleThemeMode,
  onOpenHelp,
  onOpenAbout,
}) => {
  const { t } = useTranslation();
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      setQuery("");
      setSelectedIndex(0);
      requestAnimationFrame(() => {
        inputRef.current?.focus();
        inputRef.current?.select();
      });
    }
  }, [isOpen]);

  // Keep selected item visible in list
  useEffect(() => {
    if (listRef.current) {
      const items = listRef.current.querySelectorAll<HTMLDivElement>("[data-command-item]");
      if (items[selectedIndex]) {
        items[selectedIndex].scrollIntoView({ block: "nearest" });
      }
    }
  }, [selectedIndex]);

  const staticCommands: CommandItem[] = useMemo(() => {
    const items: (CommandItem | null)[] = [
      {
        id: "v-editor",
        title: t("commandCenter.viewEditor", "Ansicht: Einzeldokument-Editor"),
        category: "views",
        icon: <FileText className="w-4 h-4 text-indigo-500" />,
        action: () => onChangeViewMode("editor"),
      },
      {
        id: "v-composite",
        title: t("commandCenter.viewComposite", "Ansicht: Verbundansicht (Fließtext)"),
        category: "views",
        icon: <BookOpen className="w-4 h-4 text-indigo-500" />,
        action: () => onChangeViewMode("composite"),
      },
      {
        id: "v-corkboard",
        title: t("commandCenter.viewCorkboard", "Ansicht: Pinnwand (Corkboard)"),
        category: "views",
        icon: <LayoutGrid className="w-4 h-4 text-amber-500" />,
        action: () => onChangeViewMode("corkboard"),
      },
      {
        id: "v-outliner",
        title: t("commandCenter.viewOutliner", "Ansicht: Gliederung (Outliner)"),
        category: "views",
        icon: <List className="w-4 h-4 text-blue-500" />,
        action: () => onChangeViewMode("outliner"),
      },
      {
        id: "v-codex",
        title: t("commandCenter.viewCodex", "Ansicht: Story Bible / Codex"),
        category: "views",
        icon: <Bookmark className="w-4 h-4 text-purple-500" />,
        action: () => onChangeViewMode("codex"),
      },
      {
        id: "v-timeline",
        title: t("commandCenter.viewTimeline", "Ansicht: Story-Zeitstrahl (Timeline)"),
        category: "views",
        icon: <Calendar className="w-4 h-4 text-rose-500" />,
        action: () => onChangeViewMode("timeline"),
      },
      {
        id: "v-dashboard",
        title: t("commandCenter.viewDashboard", "Ansicht: Manuskript- & Projektübersicht"),
        category: "views",
        icon: <LayoutDashboard className="w-4 h-4 text-emerald-500" />,
        action: () => {
          const msRoot = nodes.find(
            (n) => !n.parentId && (n.id === "n_ms" || /manuskript|manuscript|buch|novel|entwurf/i.test(n.title || ""))
          );
          if (msRoot) {
            onSelectNode(msRoot.id);
            onChangeViewMode("editor");
          } else {
            onChangeViewMode("dashboard");
          }
        },
      },
      {
        id: "v-intelligence",
        title: t("commandCenter.viewIntelligence", "Ansicht: Szenen-Intelligenz"),
        category: "views",
        icon: <BrainCircuit className="w-4 h-4 text-purple-500" />,
        action: () => onChangeViewMode("intelligence"),
      },
      onOpenPrint
        ? {
            id: "a-print",
            title: t("commandCenter.actionPrint", "Druckstudio: Buchdruck, Normseite & Lektorat (Strg+P)"),
            category: "actions",
            icon: <Printer className="w-4 h-4 text-indigo-500" />,
            action: onOpenPrint,
          }
        : null,
      {
        id: "a-add-text",
        title: t("commandCenter.actionAddText", "Neue Szene / Text anlegen"),
        category: "actions",
        icon: <Plus className="w-4 h-4 text-indigo-500" />,
        action: onAddText,
      },
      {
        id: "a-add-folder",
        title: t("commandCenter.actionAddFolder", "Neues Kapitel / Ordner anlegen"),
        category: "actions",
        icon: <Folder className="w-4 h-4 text-amber-500" />,
        action: onAddFolder,
      },
      onOpenCompile
        ? {
            id: "a-compile",
            title: t("commandCenter.actionCompile", "Manuskript kompilieren (DOCX, PDF, EPUB)"),
            category: "actions",
            icon: <Printer className="w-4 h-4 text-slate-500" />,
            action: onOpenCompile,
          }
        : null,
      onOpenSnapshot
        ? {
            id: "a-snapshot",
            title: t("commandCenter.actionSnapshot", "Snapshot-Sicherung anlegen / Diff vergleichen"),
            category: "actions",
            icon: <History className="w-4 h-4 text-slate-500" />,
            action: onOpenSnapshot,
          }
        : null,
      onOpenSearch
        ? {
            id: "a-search",
            title: t("commandCenter.actionSearch", "Projektweite Volltextsuche öffnen"),
            category: "actions",
            icon: <Search className="w-4 h-4 text-slate-500" />,
            action: onOpenSearch,
          }
        : null,
      onOpenStats
        ? {
            id: "a-stats",
            title: t("commandCenter.actionStats", "Schreibstatistiken & Pomodoro-Timer"),
            category: "actions",
            icon: <Timer className="w-4 h-4 text-amber-500" />,
            action: onOpenStats,
          }
        : null,
      onOpenRoyalty
        ? {
            id: "a-royalty",
            title: t("commandCenter.actionRoyalty", "Tantiemen- & Druckkostenrechner (KDP / KDY)"),
            category: "actions",
            icon: <Coins className="w-4 h-4 text-emerald-500" />,
            action: onOpenRoyalty,
          }
        : null,
      onOpenCover
        ? {
            id: "a-cover",
            title: t("commandCenter.actionCover", "Cover-Studio & Buchrückenrechner"),
            category: "actions",
            icon: <BookMarked className="w-4 h-4 text-purple-500" />,
            action: onOpenCover,
          }
        : null,
      onOpenBetaFeedback
        ? {
            id: "a-beta-feedback",
            title: t("commandCenter.actionBetaFeedback", "Beta-Leser Feedback verwalten"),
            category: "actions",
            icon: <MessageSquare className="w-4 h-4 text-indigo-500" />,
            action: onOpenBetaFeedback,
          }
        : null,
      onOpenScrivener
        ? {
            id: "a-scrivener",
            title: t("commandCenter.actionScrivener", "Scrivener-Projekt importieren (.scriv)"),
            category: "actions",
            icon: <FileUp className="w-4 h-4 text-emerald-500" />,
            action: onOpenScrivener,
          }
        : null,
      onOpenSettings
        ? {
            id: "a-settings",
            title: t("settings.title", "Einstellungen") + " (Strg+,)",
            category: "actions",
            icon: <Settings className="w-4 h-4 text-slate-500" />,
            action: onOpenSettings,
          }
        : null,
      onOpenThemeModal
        ? {
            id: "a-theme",
            title: t("header.themes", "Themes & Farbschemata"),
            category: "actions",
            icon: <Palette className="w-4 h-4 text-indigo-500" />,
            action: onOpenThemeModal,
          }
        : null,
      onToggleThemeMode
        ? {
            id: "a-darkmode",
            title: t("header.toggleThemeLight", "Hell-/Dunkelmodus umschalten"),
            category: "actions",
            icon: <Sun className="w-4 h-4 text-amber-500" />,
            action: onToggleThemeMode,
          }
        : null,
      onOpenHelp
        ? {
            id: "a-help",
            title: t("header.help", "Hilfe & Dokumentation") + " (F1)",
            category: "actions",
            icon: <HelpCircle className="w-4 h-4 text-amber-500" />,
            action: onOpenHelp,
          }
        : null,
      onOpenAbout
        ? {
            id: "a-about",
            title: t("menu.about", "Über MiraNovel"),
            category: "actions",
            icon: <Info className="w-4 h-4 text-indigo-500" />,
            action: onOpenAbout,
          }
        : null,
    ];

    return items.filter((item): item is CommandItem => item !== null);
  }, [
    t,
    onChangeViewMode,
    onAddText,
    onAddFolder,
    onOpenCompile,
    onOpenSnapshot,
    onOpenSearch,
    onOpenStats,
    onOpenRoyalty,
    onOpenCover,
    onOpenPrint,
    onOpenScrivener,
    onOpenSettings,
    onOpenThemeModal,
    onToggleThemeMode,
    onOpenHelp,
    onOpenAbout,
  ]);

  const docCommands: CommandItem[] = useMemo(() => {
    return nodes
      .filter((n) => n.type !== "trash")
      .map((node) => ({
        id: `doc-${node.id}`,
        title: `${t("commandCenter.docPrefix", "Dokument")}: ${node.title}`,
        category: "docs" as const,
        icon: isChapterNode(nodes, node) ? (
          <BookOpen className="w-4 h-4 text-amber-500 shrink-0" />
        ) : isSceneNode(nodes, node) ? (
          <FileText className="w-4 h-4 text-indigo-500 shrink-0" />
        ) : node.type === "folder" ? (
          <Folder className="w-4 h-4 text-blue-500 shrink-0" />
        ) : (
          <FileText className="w-4 h-4 text-slate-400 shrink-0" />
        ),
        action: () => {
          onSelectNode(node.id);
          onChangeViewMode("editor");
        },
      }));
  }, [nodes, onSelectNode, onChangeViewMode, t]);

  // Token-based smart search filter
  const filteredItems = useMemo(() => {
    const raw = query.trim().toLowerCase();
    if (!raw) {
      return [...staticCommands, ...docCommands.slice(0, 6)];
    }
    const tokens = raw.split(/\s+/).filter(Boolean);
    const combined = [...staticCommands, ...docCommands];

    return combined.filter((item) => {
      const targetText = `${item.title} ${item.category}`.toLowerCase();
      return tokens.every((token) => targetText.includes(token));
    });
  }, [query, staticCommands, docCommands]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((p) => (p + 1) % Math.max(1, filteredItems.length));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((p) => (p - 1 + filteredItems.length) % Math.max(1, filteredItems.length));
    } else if (e.key === "Enter" && filteredItems[selectedIndex]) {
      e.preventDefault();
      const target = filteredItems[selectedIndex];
      onClose();
      target.action();
    } else if (e.key === "Escape") {
      e.preventDefault();
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-start justify-center pt-24 p-4 animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl w-full max-w-xl overflow-hidden flex flex-col text-slate-800 dark:text-slate-100"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        <div className="p-3 border-b border-slate-200 dark:border-slate-800 flex items-center gap-3 bg-slate-50/50 dark:bg-slate-950/50">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            placeholder={t(
              "commandCenter.placeholder",
              "Suchen oder Befehl eingeben... (z. B. 'Timeline', 'Export', 'Kapitel')"
            )}
            className="flex-1 bg-transparent text-sm outline-none placeholder:text-slate-400"
          />
          <kbd className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-[10px] text-slate-500 font-mono">
            ESC
          </kbd>
        </div>

        <div ref={listRef} className="max-h-80 overflow-y-auto p-2 space-y-1">
          {filteredItems.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-400">
              {t("commandCenter.noResults", "Keine passenden Befehle oder Dokumente gefunden.")}
            </div>
          ) : (
            filteredItems.map((item, index) => {
              const isSelected = index === selectedIndex;
              return (
                <div
                  key={item.id}
                  data-command-item
                  onClick={() => {
                    onClose();
                    item.action();
                  }}
                  onMouseEnter={() => setSelectedIndex(index)}
                  className={`flex items-center justify-between p-2.5 rounded-xl cursor-pointer text-xs transition-colors ${
                    isSelected
                      ? "bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-300 font-medium"
                      : "text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/50"
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1 mr-2">
                    {item.icon}
                    <span className="truncate">{item.title}</span>
                  </div>
                  <span className="text-[10px] text-slate-400 font-mono uppercase tracking-wider shrink-0">
                    {item.category}
                  </span>
                </div>
              );
            })
          )}
        </div>

        <div className="p-2 border-t border-slate-100 dark:border-slate-800/60 bg-slate-50 dark:bg-slate-950 px-4 flex items-center justify-between text-[11px] text-slate-400 font-mono">
          <span>{t("commandCenter.footerHint", "↑↓ Navigieren · ↵ Ausführen")}</span>
          <span>Strg + K</span>
        </div>
      </div>
    </div>
  );
};
