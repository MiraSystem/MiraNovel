import { describe, it, expect } from "vitest";
import {
  CriticMarkupExtension,
  CriticInsertion,
  CriticDeletion,
  CriticComment,
  CriticHighlight,
  CriticFootnote,
} from "./criticMarkup";

describe("CriticMarkupExtension", () => {
  it("defines all necessary CriticMarkup marks", () => {
    expect(CriticInsertion.name).toBe("criticInsertion");
    expect(CriticDeletion.name).toBe("criticDeletion");
    expect(CriticComment.name).toBe("criticComment");
    expect(CriticHighlight.name).toBe("criticHighlight");
    expect(CriticFootnote.name).toBe("criticFootnote");
  });

  it("registers child marks in addExtensions", () => {
    const ext = CriticMarkupExtension.configure();
    // @ts-expect-error accessing addExtensions internal
    const subExtensions = ext.config.addExtensions?.call({ options: { getCriticMarkup: () => true } });
    expect(subExtensions).toBeDefined();
    expect(subExtensions!).toHaveLength(5);
    const names = subExtensions!.map((e: any) => e.name);
    expect(names).toContain("criticInsertion");
    expect(names).toContain("criticDeletion");
    expect(names).toContain("criticComment");
    expect(names).toContain("criticHighlight");
    expect(names).toContain("criticFootnote");
  });

  it("registers input rules for insertion, deletion, comment, highlight, and footnote", () => {
    const ext = CriticMarkupExtension.configure();
    // @ts-expect-error accessing addInputRules internal
    const rules = ext.config.addInputRules?.call({ options: { getCriticMarkup: () => true } });
    expect(rules).toHaveLength(5);
  });
});
