import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { DiffWord, SnapshotMeta } from "../../types/snapshot";
import { projectApi } from "../../api/projectApi";
import { computeWordDiff } from "../../utils/diffUtils";
import { htmlToPlainText } from "./htmlToPlainText";
import { snapshotErrorText } from "./snapshotError";

interface UseSnapshotsArgs {
  isOpen: boolean;
  projectPath: string;
  nodeId: string;
  currentBody: string;
  onRestore: (restoredBody: string) => void;
  /** Speichert ungesicherte Editor-Änderungen, bevor ein Snapshot von der Festplatte gelesen wird. */
  onFlushSave?: () => Promise<void> | void;
  formatTime: (ts: string) => string;
}

export function useSnapshots({ isOpen, projectPath, nodeId, currentBody, onRestore, onFlushSave, formatTime }: UseSnapshotsArgs) {
  const { t } = useTranslation();
  const [snapshots, setSnapshots] = useState<SnapshotMeta[]>([]);
  const [busy, setBusy] = useState(false);
  const [listLoading, setListLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [diff, setDiff] = useState<{ snapshot: SnapshotMeta; words: DiffWord[] } | null>(null);

  const nodeRef = useRef(nodeId);
  nodeRef.current = nodeId;
  const busyRef = useRef(false);

  const loadList = useCallback(
    async (target: string) => {
      setListLoading(true);
      try {
        const list = await projectApi.listSnapshots(projectPath, target);
        if (nodeRef.current === target) setSnapshots(list);
      } catch (err) {
        if (nodeRef.current === target) setError(snapshotErrorText(err, t("snapshots.errorLoading", "Fehler beim Laden der Snapshots.")));
      } finally {
        if (nodeRef.current === target) setListLoading(false);
      }
    },
    [projectPath, t],
  );

  useEffect(() => {
    if (!isOpen || !nodeId) return;
    setSnapshots([]);
    setDiff(null);
    setError(null);
    loadList(nodeId);
  }, [isOpen, nodeId, loadList]);

  /** Nur eine Aktion gleichzeitig (kein doppelter Rollback per Doppelklick). */
  const exclusive = async (fallbackError: string, task: (target: string) => Promise<void>): Promise<boolean> => {
    if (busyRef.current || !nodeId) return false;
    busyRef.current = true;
    setBusy(true);
    setError(null);
    const target = nodeId;
    try {
      await task(target);
      return true;
    } catch (err) {
      setError(snapshotErrorText(err, fallbackError));
      return false;
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const create = (description: string) =>
    exclusive(t("snapshots.errorCreating", "Snapshot konnte nicht erstellt werden."), async (target) => {
      await onFlushSave?.();
      await projectApi.createSnapshot(projectPath, target, description.trim() || undefined);
      if (nodeRef.current === target) await loadList(target);
    });

  const compare = (snap: SnapshotMeta) =>
    exclusive(t("snapshots.errorComparing", "Snapshot konnte für den Vergleich nicht gelesen werden."), async (target) => {
      const oldBody = await projectApi.readSnapshot(projectPath, target, snap.timestamp);
      if (nodeRef.current !== target) return;
      setDiff({ snapshot: snap, words: computeWordDiff(htmlToPlainText(oldBody), htmlToPlainText(currentBody)) });
    });

  const rollback = (snap: SnapshotMeta) => {
    const time = formatTime(snap.timestamp);
    const question = t(
      "snapshots.confirmRollback",
      "Möchtest du das Dokument wirklich auf den Stand vom {{time}} zurücksetzen? Ein automatischer Sicherheits-Snapshot des aktuellen Stands wird vorab angelegt.",
      { time },
    );
    if (busyRef.current || !window.confirm(question)) return Promise.resolve(false);

    return exclusive(t("snapshots.errorRollback", "Fehler bei der Wiederherstellung des Snapshots."), async (target) => {
      // Erst ungespeicherte Änderungen sichern, sonst fehlen sie im Sicherheits-Snapshot.
      await onFlushSave?.();
      await projectApi.createSnapshot(
        projectPath,
        target,
        t("snapshots.autoBackupBeforeRollback", "Sicherheits-Snapshot vor Rollback auf {{time}}", { time }),
      );
      await projectApi.restoreSnapshot(projectPath, target, snap.timestamp);
      const restored = await projectApi.readSnapshot(projectPath, target, snap.timestamp);
      if (nodeRef.current !== target) return;
      onRestore(restored);
      setDiff(null);
      await loadList(target);
    });
  };

  return {
    snapshots,
    busy,
    listLoading,
    error,
    clearError: () => setError(null),
    diff,
    closeDiff: () => setDiff(null),
    create,
    compare,
    rollback,
  };
}
