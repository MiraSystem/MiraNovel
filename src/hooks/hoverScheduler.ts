/**
 * Reiner Zustandsautomat fuer die Hover-Infokarten: 250 ms Oeffnungs-
 * verzögerung, 150 ms Schliess-Frist, sofortiger Wechsel zwischen Treffern.
 * Isoliert vom DOM, damit die Timer-Logik ohne Browser getestet werden kann.
 */

export interface HoverSchedulerOptions<T> {
  openDelayMs: number;
  closeDelayMs: number;
  /** Prueft, ob zwei Targets derselbe Treffer sind. */
  isSameTarget: (a: T, b: T) => boolean;
  onOpen: (target: T) => void;
  onClose: () => void;
  setTimer?: (fn: () => void, ms: number) => ReturnType<typeof setTimeout>;
  clearTimer?: (id: ReturnType<typeof setTimeout>) => void;
}

export interface HoverScheduler<T> {
  onHitEnter(target: T): void;
  onHitLeave(): void;
  onCardEnter(): void;
  onCardLeave(): void;
  forceClose(): void;
  isOpen(): boolean;
  current(): T | null;
  destroy(): void;
}

export function createHoverScheduler<T>(options: HoverSchedulerOptions<T>): HoverScheduler<T> {
  const {
    openDelayMs,
    closeDelayMs,
    isSameTarget,
    onOpen,
    onClose,
    setTimer = (fn, ms) => setTimeout(fn, ms),
    clearTimer = (id) => clearTimeout(id),
  } = options;

  let openTarget: T | null = null;
  let pendingTarget: T | null = null;
  let openTimer: ReturnType<typeof setTimeout> | null = null;
  let closeTimer: ReturnType<typeof setTimeout> | null = null;
  let destroyed = false;

  const clearOpenTimer = () => {
    if (openTimer !== null) {
      clearTimer(openTimer);
      openTimer = null;
    }
  };

  const clearCloseTimer = () => {
    if (closeTimer !== null) {
      clearTimer(closeTimer);
      closeTimer = null;
    }
  };

  const closeNow = () => {
    clearOpenTimer();
    clearCloseTimer();
    pendingTarget = null;
    if (openTarget !== null) {
      openTarget = null;
      if (!destroyed) onClose();
    }
  };

  return {
    onHitEnter(target) {
      if (destroyed) return;
      clearCloseTimer();

      if (openTarget !== null) {
        if (isSameTarget(openTarget, target)) return;
        // Karte ist offen: anderer Treffer => unmittelbar aktualisieren.
        clearOpenTimer();
        pendingTarget = null;
        openTarget = target;
        onOpen(target);
        return;
      }

      if (pendingTarget !== null) {
        if (isSameTarget(pendingTarget, target)) return;
        clearOpenTimer();
      }

      pendingTarget = target;
      clearOpenTimer();
      openTimer = setTimer(() => {
        openTimer = null;
        if (destroyed || pendingTarget === null) return;
        openTarget = pendingTarget;
        pendingTarget = null;
        onOpen(openTarget);
      }, openDelayMs);
    },

    onHitLeave() {
      if (pendingTarget !== null) {
        // Noch nicht geoeffnet: Offnungstimer einfach abbrechen.
        clearOpenTimer();
        pendingTarget = null;
      }
      if (openTarget === null) return;
      clearCloseTimer();
      closeTimer = setTimer(() => {
        closeTimer = null;
        closeNow();
      }, closeDelayMs);
    },

    onCardEnter() {
      clearCloseTimer();
    },

    onCardLeave() {
      if (openTarget === null) return;
      clearCloseTimer();
      closeTimer = setTimer(() => {
        closeTimer = null;
        closeNow();
      }, closeDelayMs);
    },

    forceClose() {
      closeNow();
    },

    isOpen() {
      return openTarget !== null;
    },

    current() {
      return openTarget;
    },

    destroy() {
      destroyed = true;
      clearOpenTimer();
      clearCloseTimer();
      openTarget = null;
      pendingTarget = null;
    },
  };
}
