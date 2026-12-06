import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { CompilePresetSelector } from "./CompilePresetSelector";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (_k: string, fallback: string) => fallback,
    i18n: { language: "de" },
  }),
}));

describe("CompilePresetSelector", () => {
  it("renders all 5 presets including RTF Manuskript", () => {
    const html = renderToStaticMarkup(
      <CompilePresetSelector preset="rtf_manuscript" onChange={() => {}} />
    );

    expect(html).toContain("Normseite Manuskript");
    expect(html).toContain("Taschenbuch (KDP / Print)");
    expect(html).toContain("E-Book (EPUB 3)");
    expect(html).toContain("Reines Markdown");
    expect(html).toContain("RTF Manuskript");
    expect(html).toContain(".rtf");
  });

  it("marks the active preset as aria-checked=true", () => {
    const html = renderToStaticMarkup(
      <CompilePresetSelector preset="rtf_manuscript" onChange={() => {}} />
    );

    // RTF sollte aria-checked="true" haben
    expect(html).toContain('aria-checked="true"');
    expect(html).toContain('col-span-2');
  });
});
