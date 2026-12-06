import { describe, it, expect } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { useProjectOpenLock } from "./useProjectOpenLock";

describe("useProjectOpenLock", () => {
  it("renders correctly with default lock state", () => {
    const TestComponent = () => {
      const { busyKey, isBusy } = useProjectOpenLock();
      return React.createElement("div", null, isBusy ? `busy:${busyKey}` : "idle");
    };

    const html = renderToStaticMarkup(<TestComponent />);
    expect(html).toContain("idle");
  });
});
