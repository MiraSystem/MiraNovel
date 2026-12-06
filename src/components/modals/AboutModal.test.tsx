import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { AboutModal } from "./AboutModal";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (_k: string, fallback: string) => fallback,
    i18n: { language: "de" },
  }),
}));

describe("AboutModal", () => {
  it("renders nothing when closed", () => {
    const html = renderToStaticMarkup(<AboutModal isOpen={false} onClose={() => {}} />);
    expect(html).toBe("");
  });

  it("renders app information, creator and copyright", () => {
    const html = renderToStaticMarkup(<AboutModal isOpen={true} onClose={() => {}} />);
    expect(html).toContain("MiraNovel");
    expect(html).toContain("Kemal Akçocuk");
    expect(html).toContain("© 2026 MiraNovel");
    expect(html).toContain("Unsere Vision");
  });
});
