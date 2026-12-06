import { useSyncExternalStore } from "react";
import { getProjectBusyKey, subscribeProjectLock } from "../utils/projectOpenLock";

/** Liest den globalen Sperrzustand für die Anzeige (Spinner, disabled). */
export function useProjectOpenLock() {
  const busyKey = useSyncExternalStore(subscribeProjectLock, getProjectBusyKey, getProjectBusyKey);
  return { busyKey, isBusy: busyKey !== null };
}
