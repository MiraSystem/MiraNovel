import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { AlertCircle, Camera, Loader2, ShieldAlert, X } from "lucide-react";
import { SnapshotDiffModal } from "./SnapshotDiffModal";
import { SnapshotCreateBar } from "./SnapshotCreateBar";
import { SnapshotSearchBar } from "./SnapshotSearchBar";
import { SnapshotList } from "./SnapshotList";
import { useSnapshots } from "./useSnapshots";
import { formatSnapshotTimestamp } from "./formatSnapshotTimestamp";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  projectPath: string;
  nodeId: string;
  currentBody: string;
  onRestore: (restoredBody: string) => void;
  /**
   * Optional, aber empfohlen: speichert den aktuellen Editor-Text sofort.
   * Ohne das fehlen in Snapshots die Änderungen der letzten Sekunden (Autosave-Verzögerung).
   */
  onFlushSave?: () => Promise<void> | void;
}

export const SnapshotDrawer: React.FC<Props> = ({ isOpen, onClose, projectPath, nodeId, currentBody, onRestore, onFlushSave }) => {
  const { t, i18n } = useTranslation();
  const [searchQuery, setSearchQuery] = useState("");
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  const formatTime = useCallback((ts: string) => formatSnapshotTimestamp(ts, i18n.language), [i18n.language]);
  const snaps = useSnapshots({ isOpen, projectPath, nodeId, currentBody, onRestore, onFlushSave, formatTime });

  useEffect(() => {
    if (isOpen) setSearchQuery("");
  }, [isOpen, nodeId]);

  useEffect(() => {
    if (isOpen) closeButtonRef.current?.focus();
  }, [isOpen]);

  // Escape schließt den Drawer nur, wenn kein Vergleich offen ist (den schließt das Modal selbst).
  const diffOpen = snaps.diff !== null;
  useEffect(() => {
    if (!isOpen || diffOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, diffOpen, onClose]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return snaps.snapshots;
    return snaps.snapshots.filter(
      (s) => s.description?.toLowerCase().includes(q) || formatTime(s.timestamp).toLowerCase().includes(q),
    );
  }, [snaps.snapshots, searchQuery, formatTime]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity animate-in fade-in duration-200"
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        className="relative z-10 w-full sm:w-[420px] max-w-[calc(100vw-1rem)] bg-slate-100 dark:bg-slate-900 text-slate-900 dark:text-slate-100 border-l border-slate-300 dark:border-slate-700 shadow-2xl flex flex-col h-full animate-in slide-in-from-right duration-200 overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-label={t("snapshots.drawerTitle", "Snapshots & Versionen")}
      >
        <div className="px-4 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-white dark:bg-slate-950 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border border-indigo-500/25 flex items-center justify-center shrink-0">
              <Camera className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                {t("snapshots.drawerTitle", "Snapshots & Versionen")}
              </h2>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                {t("snapshots.drawerSubtitle", "Textstände sichern & vergleichen")}
              </p>
            </div>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 font-mono text-slate-600 dark:text-slate-300 border border-slate-200/60 dark:border-slate-700/60 shrink-0">
              {snaps.snapshots.length}
            </span>
            {snaps.busy && <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-500 shrink-0" />}
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label={t("common.close", "Schließen")}
            title={t("common.closeEsc", "Schließen (ESC)")}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {snaps.error && (
          <div role="alert" className="p-3 bg-rose-500/10 border-b border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs flex items-start gap-2 shrink-0">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <p className="flex-1 min-w-0 font-semibold break-words select-text">{snaps.error}</p>
            <button
              type="button"
              onClick={snaps.clearError}
              aria-label={t("common.close", "Schließen")}
              className="text-rose-400 hover:text-rose-600 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <SnapshotCreateBar disabled={snaps.busy || !nodeId} onCreate={snaps.create} />

        {snaps.snapshots.length > 0 && <SnapshotSearchBar value={searchQuery} onChange={setSearchQuery} />}

        <SnapshotList
          snapshots={snaps.snapshots}
          filtered={filtered}
          query={searchQuery}
          loading={snaps.listLoading}
          busy={snaps.busy}
          formatTime={formatTime}
          onCompare={snaps.compare}
          onRollback={snaps.rollback}
        />

        <div className="p-2.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/80 text-[10px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5 shrink-0">
          <ShieldAlert className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
          <span>{t("snapshots.safetyNotice", "Vor jedem Rollback wird automatisch ein Sicherheits-Snapshot angelegt.")}</span>
        </div>

        {snaps.diff && (
          <SnapshotDiffModal
            snapshot={snaps.diff.snapshot}
            diffWords={snaps.diff.words}
            onClose={snaps.closeDiff}
            formatTimestamp={formatTime}
          />
        )}
      </aside>
    </div>
  );
};
