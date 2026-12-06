import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { ViewLayoutContainer } from "./ViewLayoutContainer";

describe("ViewLayoutContainer", () => {
  it("renders children with standard px-6 padding and no mx-auto", () => {
    const html = renderToStaticMarkup(
      <ViewLayoutContainer>
        <div data-testid="test-content">Ansichtsinhalt</div>
      </ViewLayoutContainer>
    );

    expect(html).toContain("Ansichtsinhalt");
    expect(html).toContain("px-6 py-6");
    expect(html).toContain("w-full");
    expect(html).not.toContain("mx-auto");
  });

  it("renders optional header with matching px-6 padding", () => {
    const html = renderToStaticMarkup(
      <ViewLayoutContainer
        header={<div data-testid="test-header">Toolbar / Filter</div>}
      >
        <div>Content</div>
      </ViewLayoutContainer>
    );

    expect(html).toContain("Toolbar / Filter");
    expect(html).toContain("h-11 border-b");
    expect(html).toContain("px-6");
  });

  it("supports scrollable=false for fixed split views", () => {
    const html = renderToStaticMarkup(
      <ViewLayoutContainer scrollable={false}>
        <div>Fixed Content</div>
      </ViewLayoutContainer>
    );

    expect(html).toContain("overflow-hidden");
    expect(html).not.toContain("overflow-y-auto");
  });
});
