import { describe, it, expect } from "vitest";
import {
  getProjectBusyKey,
  subscribeProjectLock,
  runProjectExclusive,
} from "./projectOpenLock";

describe("projectOpenLock", () => {
  it("initializes with null busy key", () => {
    expect(getProjectBusyKey()).toBeNull();
  });

  it("notifies subscribers and manages lock state during execution", async () => {
    const keys: Array<string | null> = [];
    const unsubscribe = subscribeProjectLock(() => {
      keys.push(getProjectBusyKey());
    });

    let resolver: (v: string) => void;
    const taskPromise = runProjectExclusive("proj-1", () => new Promise<string>((res) => { resolver = res; }));

    expect(getProjectBusyKey()).toBe("proj-1");

    // Concurrent call should be rejected immediately
    const concurrent = await runProjectExclusive("proj-2", () => Promise.resolve("proj-2-done"));
    expect(concurrent).toBeUndefined();

    resolver!("done");
    const result = await taskPromise;
    expect(result).toBe("done");
    expect(getProjectBusyKey()).toBeNull();

    unsubscribe();
  });
});
