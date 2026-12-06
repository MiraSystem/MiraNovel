import React, { useState, useEffect, useMemo, useRef } from "react";
import { useTranslation } from "react-i18next";
import { projectApi, SearchResult } from "../../api/projectApi";
import { Search, X, FileText, BookOpen, Bookmark } from "lucide-react";
import { BinderNode } from "../../types/project";
import { isChapterNode, isSceneNode, getNodeSectionType } from "../../utils/binderOperations";
import { sanitizeHtml } from "../../utils/sanitizeHtml";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  projectPath: string;
  onSelectNode: (nodeId: string) => void;
  nodes?: BinderNode[];
}

type SearchCategoryFilter = "all" | "scene" | "chapter" | "research";

export const ProjectSearchModal: React.FC<Props> = ({
  isOpen,
  onClose,
  projectPath,
  onSelectNode,
  nodes = [],
}) => {
  const { t } = useTranslation();
  const [query, setQuery] = useState("");
  const [rawResults, setRawResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [categoryFilter, setCategoryFilter] = useState<SearchCategoryFilter>("all");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
    } else {
      setQuery("");
      setRawResults([]);
      setCategoryFilter("all");
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !query.trim()) {
      setRawResults([]);
      return;
    }

    let isMounted = true;
    setLoading(true);

    const timer = setTimeout(async () => {
      try {
        const res = await projectApi.searchProject(projectPath, query.trim());
        if (isMounted) {
          setRawResults(res);
          setSelectedIndex(0);
        }
      } catch {
        if (isMounted) setRawResults([]);
      } finally {
        if (isMounted) setLoading(false);
      }
    }, 200);

    return () => {
      isMounted = false;
      clearTimeout(timer);
    };
  }, [isOpen, query, projectPath]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  const nodeMap = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);

  const getNodeCategory = (nodeId: string, title: string): "scene" | "chapter" | "research" => {
    const node = nodeMap.get(nodeId);
    if (node) {
      if (node.type === "research" || getNodeSectionType(nodes, node) === "research" || node.parentId === "n_res") {
        return "research";
      }
      if (isChapterNode(nodes, node)) {
        return "chapter";
      }
      if (isSceneNode(nodes, node) || node.type === "text") {
        return "scene";
      }
    }
    // Fallback based on title
    if (/kapitel|chapter/i.test(title)) return "chapter";
    if (/recherche|notiz|research/i.test(title)) return "research";
    return "scene";
  };

  const filteredResults = useMemo(() => {
    if (categoryFilter === "all") return rawResults;
    return rawResults.filter((item) => getNodeCategory(item.node_id, item.title) === categoryFilter);
  }, [rawResults, categoryFilter, nodes]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      onClose();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev < filteredResults.length - 1 ? prev + 1 : prev));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev > 0 ? prev - 1 : prev));
    } else if (e.key === "Enter" && filteredResults[selectedIndex]) {
      e.preventDefault();
      handleSelect(filteredResults[selectedIndex].node_id);
    }
  };

  const handleSelect = (nodeId: string) => {
    onSelectNode(nodeId);
    onClose();
  };

  const formatSnippet = (snippet: string, searchQuery: string): string => {
    if (!snippet) return "";
    let safeSnippet = sanitizeHtml(snippet);

    // If snippet does not already contain highlight tags, highlight search terms safely
    if (!safeSnippet.includes("<b>") && !safeSnippet.includes("<mark>") && searchQuery.trim()) {
      const escapedQuery = searchQuery.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = new RegExp(`(${escapedQuery})`, "gi");
      safeSnippet = safeSnippet.replace(
        regex,
        '<mark class="bg-amber-200/60 dark:bg-amber-800/60 text-slate-900 dark:text-slate-100 px-0.5 rounded font-medium">$1</mark>'
      );
    }

    return safeSnippet;
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-24 p-4 select-none">
      <div className="fixed inset-0 bg-black/50 backdrop-blur-xs transition-opacity" onClick={onClose} aria-hidden="true" />
      <div className="relative z-10 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-800 shadow-2xl rounded-xl w-full max-w-xl flex flex-col overflow-hidden">
        {/* Search input bar */}
        <div className="p-3 border-b border-slate-200 dark:border-slate-800 flex items-center space-x-2 bg-slate-50 dark:bg-slate-950/60">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            placeholder={t("search.placeholder", "Projekt durchsuchen (z.B. Figur, Ort, Begriff)...")}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            className="flex-1 bg-transparent text-sm outline-hidden placeholder:text-slate-400 text-slate-800 dark:text-slate-100"
          />
          {query && (
            <button
              onClick={() => setQuery("")}
              className="p-1 rounded text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200/50 dark:hover:bg-slate-800 transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          <kbd className="text-[10px] bg-slate-200 dark:bg-slate-800 px-1.5 py-0.5 rounded text-slate-500 font-mono">
            ESC
          </kbd>
        </div>

        {/* Filter categories */}
        <div className="flex items-center gap-1.5 px-3 py-1.5 border-b border-slate-100 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-900/40 text-[11px]">
          {(
            [
              { id: "all", label: t("search.filterAll", "Alle") },
              { id: "scene", label: t("search.filterScenes", "Szenen") },
              { id: "chapter", label: t("search.filterChapters", "Kapitel") },
              { id: "research", label: t("search.filterResearch", "Recherche") },
            ] as const
          ).map((filter) => (
            <button
              key={filter.id}
              onClick={() => {
                setCategoryFilter(filter.id);
                setSelectedIndex(0);
              }}
              className={`px-2.5 py-0.5 rounded-full font-medium transition-colors cursor-pointer ${
                categoryFilter === filter.id
                  ? "bg-indigo-100 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 font-semibold"
                  : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-200/40 dark:hover:bg-slate-800/60"
              }`}
            >
              {filter.label}
            </button>
          ))}
          <span className="ml-auto text-[10px] text-slate-400 font-mono">
            {filteredResults.length} {filteredResults.length === 1 ? t("search.matchSingular", "Treffer") : t("search.matchPlural", "Treffer")}
          </span>
        </div>

        {/* Results List */}
        <div className="max-h-96 overflow-y-auto p-2 divide-y divide-slate-100 dark:divide-slate-800/60">
          {loading ? (
            <div className="py-6 text-center text-xs text-slate-400">{t("search.searching", "Suche in Dokumenten...")}</div>
          ) : filteredResults.length > 0 ? (
            filteredResults.map((item, idx) => {
              const category = getNodeCategory(item.node_id, item.title);
              const isSelected = idx === selectedIndex;

              return (
                <div
                  key={item.node_id + idx}
                  onClick={() => handleSelect(item.node_id)}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  className={`p-2.5 rounded-lg cursor-pointer transition-colors ${
                    isSelected
                      ? "bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800"
                      : "hover:bg-slate-100/60 dark:hover:bg-slate-800/50"
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center space-x-1.5 text-xs font-semibold">
                      {category === "chapter" ? (
                        <BookOpen className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                      ) : category === "research" ? (
                        <Bookmark className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                      ) : (
                        <FileText className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                      )}
                      <span className="truncate">{item.title}</span>
                    </div>
                    <span className="text-[10px] uppercase font-mono tracking-wider text-slate-400">
                      {category}
                    </span>
                  </div>

                  {/* Sanitized HTML Snippet with Highlighting */}
                  <div
                    className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed [&_b]:text-indigo-900 dark:[&_b]:text-indigo-200 [&_b]:bg-yellow-200/50 dark:[&_b]:bg-yellow-900/50 [&_b]:px-0.5 [&_b]:rounded-xs"
                    dangerouslySetInnerHTML={{ __html: formatSnippet(item.snippet, query) }}
                  />
                </div>
              );
            })
          ) : query.trim() ? (
            <div className="py-6 text-center text-xs text-slate-400">
              {t("search.noMatches", "Keine Treffer für „{{query}}“ gefunden.", { query })}
            </div>
          ) : (
            <div className="py-6 text-center text-xs text-slate-400">
              {t("search.prompt", "Gib einen Suchbegriff ein, um alle Szenen und Kapitel zu durchsuchen.")}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
