import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { IconButton } from "./IconButton";
import { Search } from "lucide-react";

describe("IconButton", () => {
  it("renders with correct aria-label and inactive styling", () => {
    const html = renderToStaticMarkup(<IconButton icon={Search} label="Suchen" />);
    expect(html).toContain('aria-label="Suchen"');
    expect(html).toContain('aria-pressed="false"');
    expect(html).toContain("w-9 h-9");
  });

  it("applies active styles and aria-pressed when active is true", () => {
    const html = renderToStaticMarkup(<IconButton icon={Search} label="Suchen" active />);
    expect(html).toContain('aria-pressed="true"');
    expect(html).toContain("text-indigo-600");
  });

  it("renders disabled attribute when disabled is true", () => {
    const html = renderToStaticMarkup(<IconButton icon={Search} label="Suchen" disabled />);
    expect(html).toContain("disabled");
  });

  it("applies size classes for sm, md, lg", () => {
    const smHtml = renderToStaticMarkup(<IconButton icon={Search} label="Suchen" size="sm" />);
    expect(smHtml).toContain("w-8 h-8");

    const mdHtml = renderToStaticMarkup(<IconButton icon={Search} label="Suchen" size="md" />);
    expect(mdHtml).toContain("w-9 h-9");

    const lgHtml = renderToStaticMarkup(<IconButton icon={Search} label="Suchen" size="lg" />);
    expect(lgHtml).toContain("w-10 h-10");
  });
});
