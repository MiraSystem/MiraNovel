import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { ViewErrorBoundary } from "./ViewErrorBoundary";

describe("ViewErrorBoundary", () => {
  it("renders children when no error occurs", () => {
    const html = renderToStaticMarkup(
      <ViewErrorBoundary viewName="Test View">
        <div data-testid="child-content">Normal Content</div>
      </ViewErrorBoundary>
    );
    expect(html).toContain("Normal Content");
  });

  it("renders fallback UI when getDerivedStateFromError is triggered", () => {
    const errorState = ViewErrorBoundary.getDerivedStateFromError(new Error("Simulierter Testfehler"));
    expect(errorState.hasError).toBe(true);
    expect(errorState.error?.message).toBe("Simulierter Testfehler");
  });
});
