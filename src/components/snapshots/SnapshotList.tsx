import React from "react";
import { useTranslation } from "react-i18next";
import { Camera } from "lucide-react";
import { SnapshotMeta } from "../../types/snapshot";
import { SnapshotListItem } from "./SnapshotListItem";

interface SnapshotListProps {
  snapshots: SnapshotMeta[];
  filtered: SnapshotMeta[];
  query: string;
  loading: boolean;
  busy: boolean;
  formatTime: (ts: string) => string;
  onCompare: (snap: SnapshotMeta) => void;
  onRollback: (snap: SnapshotMeta) => void;
}

export const SnapshotList: React.FC<SnapshotListProps> = ({ snapshots, filtered, query, loading, busy, formatTime, onCompare, onRollback }) => {
  const { t } = useTranslation();

  let content: React.ReactNode;
  if (loading && snapshots.length === 0) {
    content = <div className="text-center py-8 text-xs text-slate-400">{t("snapshots.loading", "Lade Snapshots...")}</div>;
  } else if (snapshots.length === 0) {
    content = (
      <div className="text-center py-10 px-4 text-xs text-slate-500 dark:text-slate-400 space-y-2">
        <div className="w-12 h-12 rounded-full bg-slate-200/70 dark:bg-slate-800 flex items-center justify-center mx-auto text-slate-400">
          <Camera className="w-6 h-6" />
        </div>
        <p className="font-medium text-slate-700 dark:text-slate-300">{t("snapshots.emptyTitle", "Noch keine Snapshots für diese Szene.")}</p>
        <p className="text-[11px] text-slate-500 dark:text-slate-400 max-w-[260px] mx-auto">
          {t("snapshots.emptyDesc", "Erstelle oben einen Snapshot, um den aktuellen Textstand festzuhalten.")}
        </p>
      </div>
    );
  } else if (filtered.length === 0) {
    content = (
      <div className="text-center py-8 text-xs text-slate-400">
        {t("snapshots.noResults", "Keine Snapshots für „{{query}}“ gefunden.", { query })}
      </div>
    );
  } else {
    content = filtered.map((snap, idx) => (
      <SnapshotListItem
        // Zeitstempel können bei sekundengenauen IDs kollidieren, daher Index als Zusatz.
        key={`${snap.timestamp}-${idx}`}
        snapshot={snap}
        formattedTime={formatTime(snap.timestamp)}
        disabled={busy}
        onCompare={() => onCompare(snap)}
        onRollback={() => onRollback(snap)}
      />
    ));
  }

  return (
    <div aria-busy={loading || busy} className="flex-1 overflow-y-auto p-3 space-y-2.5 bg-slate-100 dark:bg-slate-950/40">
      {content}
    </div>
  );
};
