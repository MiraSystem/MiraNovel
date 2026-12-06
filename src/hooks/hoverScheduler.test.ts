import { describe, expect, it, vi } from "vitest";
import { createHoverScheduler } from "./hoverScheduler";

interface FakeTimers {
  now: number;
  setTimeoutFn: (fn: () => void, ms: number) => number;
  clearTimeoutFn: (id: number) => void;
  advance: (ms: number) => void;
}

function fakeTimers(): FakeTimers {
  let now = 0;
  let nextId = 1;
  const jobs = new Map<number, { at: number; fn: () => void }>();
  return {
    get now() {
      return now;
    },
    setTimeoutFn: (fn, ms) => {
      const id = nextId++;
      jobs.set(id, { at: now + ms, fn });
      return id;
    },
    clearTimeoutFn: (id) => {
      jobs.delete(id);
    },
    advance: (ms) => {
      const target = now + ms;
      for (;;) {
        let due: { id: number; at: number; fn: () => void } | null = null;
        for (const [id, job] of jobs) {
          if (job.at <= target && (due === null || job.at < due.at)) due = { id, ...job };
        }
        if (!due) break;
        jobs.delete(due.id);
        now = due.at;
        due.fn();
      }
      now = target;
    },
  };
}

interface Target {
  name: string;
}

function makeScheduler(timers = fakeTimers()) {
  const onOpen = vi.fn();
  const onClose = vi.fn();
  const scheduler = createHoverScheduler<Target>({
    openDelayMs: 250,
    closeDelayMs: 150,
    isSameTarget: (a, b) => a === b,
    onOpen,
    onClose,
    setTimer: timers.setTimeoutFn,
    clearTimer: timers.clearTimeoutFn,
  });
  return { scheduler, onOpen, onClose, timers };
}

describe("hoverScheduler", () => {
  it("oeffnet die Karte erst nach 250 ms auf demselben Treffer", () => {
    const { scheduler, onOpen, timers } = makeScheduler();
    const a: Target = { name: "A" };
    scheduler.onHitEnter(a);
    timers.advance(200);
    expect(onOpen).not.toHaveBeenCalled();
    timers.advance(60);
    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(onOpen).toHaveBeenCalledWith(a);
  });

  it("bricht den Offnungstimer ab, wenn die Maus den Treffer vorher verlaesst", () => {
    const { scheduler, onOpen, timers } = makeScheduler();
    scheduler.onHitEnter({ name: "A" });
    timers.advance(100);
    scheduler.onHitLeave();
    timers.advance(500);
    expect(onOpen).not.toHaveBeenCalled();
  });

  it("wechselt bei geoeffneter Karte unmittelbar auf einen anderen Treffer", () => {
    const { scheduler, onOpen, timers } = makeScheduler();
    const a: Target = { name: "A" };
    const b: Target = { name: "B" };
    scheduler.onHitEnter(a);
    timers.advance(300);
    expect(onOpen).toHaveBeenLastCalledWith(a);

    scheduler.onHitEnter(b);
    expect(onOpen).toHaveBeenCalledTimes(2);
    expect(onOpen).toHaveBeenLastCalledWith(b);
  });

  it("gewaehrt 150 ms Schliessfrist, die der Nutzer zum Wechseln auf die Karte nutzt", () => {
    const { scheduler, onClose, timers } = makeScheduler();
    const a: Target = { name: "A" };
    scheduler.onHitEnter(a);
    timers.advance(300);
    expect(scheduler.isOpen()).toBe(true);

    scheduler.onHitLeave();
    timers.advance(100);
    scheduler.onCardEnter();
    timers.advance(400);
    expect(onClose).not.toHaveBeenCalled();

    scheduler.onCardLeave();
    timers.advance(140);
    expect(onClose).not.toHaveBeenCalled();
    timers.advance(20);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("schliesst sofort bei forceClose (Tippen, Escape, Scrollen, Deaktivieren)", () => {
    const { scheduler, onClose, timers } = makeScheduler();
    scheduler.onHitEnter({ name: "A" });
    timers.advance(300);
    scheduler.forceClose();
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(scheduler.isOpen()).toBe(false);
  });

  it("verwirft eine ausstehende Oeffnung beim forceClose", () => {
    const { scheduler, onOpen, timers } = makeScheduler();
    scheduler.onHitEnter({ name: "A" });
    scheduler.forceClose();
    timers.advance(1000);
    expect(onOpen).not.toHaveBeenCalled();
  });

  it("raeumt beim Destroyen offene Timer auf (Strict-Mode-sicher)", () => {
    const { scheduler, onOpen, timers } = makeScheduler();
    scheduler.onHitEnter({ name: "A" });
    scheduler.destroy();
    timers.advance(1000);
    expect(onOpen).not.toHaveBeenCalled();
  });
});
