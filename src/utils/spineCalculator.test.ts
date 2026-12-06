import { describe, it, expect } from "vitest";
import {
  calculateSpineWidth,
  calculateCoverDimensions,
  PAPER_SPECIFICATIONS,
} from "./spineCalculator";

describe("spineCalculator", () => {
  describe("calculateSpineWidth", () => {
    it("calculates accurate spine width for cream paper (KDP standard)", () => {
      // 300 pages cream paper: 300 * 0.0025 inches = 0.75 in = 19.05 mm
      const res = calculateSpineWidth(300, "cream_kdp");
      expect(res.widthIn).toBe(0.75);
      expect(res.widthMm).toBe(19.05);
      expect(res.allowSpineText).toBe(true);
    });

    it("calculates accurate spine width for white paper", () => {
      // 200 pages white paper: 200 * 0.002252 in = 0.4504 in = 11.44 mm
      const res = calculateSpineWidth(200, "white_kdp");
      expect(res.widthIn).toBe(0.4504);
      expect(res.widthMm).toBe(11.44);
    });

    it("requires at least 79 pages for spine text per KDP requirements", () => {
      expect(calculateSpineWidth(78, "cream_kdp").allowSpineText).toBe(false);
      expect(calculateSpineWidth(79, "cream_kdp").allowSpineText).toBe(true);
      expect(calculateSpineWidth(80, "cream_kdp").allowSpineText).toBe(true);
    });

    it("guards against NaN and negative numbers", () => {
      const res = calculateSpineWidth(NaN, "cream_kdp");
      expect(res.widthMm).toBe(0);
      expect(res.allowSpineText).toBe(false);

      const resNeg = calculateSpineWidth(-50, "cream_kdp");
      expect(resNeg.widthMm).toBe(0);
    });
  });

  describe("calculateCoverDimensions", () => {
    it("calculates wraparound cover with bleed and spine", () => {
      // Trim A5: 148 x 210 mm, 300 pages cream (19.05 mm spine), bleed = 3.175 mm
      // Total width = 2 * 148 + 19.05 + 2 * 3.175 = 296 + 19.05 + 6.35 = 321.40 mm
      // Total height = 210 + 2 * 3.175 = 216.35 mm
      const cover = calculateCoverDimensions(148, 210, 300, "cream_kdp");
      expect(cover.totalWidthMm).toBe(321.4);
      expect(cover.totalHeightMm).toBe(216.35);
      expect(cover.spineWidthMm).toBe(19.05);
      expect(cover.allowSpineText).toBe(true);
    });

    it("handles NaN inputs safely in cover dimensions", () => {
      const cover = calculateCoverDimensions(NaN, NaN, NaN, "cream_kdp");
      expect(Number.isFinite(cover.totalWidthMm)).toBe(true);
      expect(Number.isFinite(cover.totalHeightMm)).toBe(true);
    });
  });

  describe("PAPER_SPECIFICATIONS", () => {
    it("has valid specifications for all supported paper types", () => {
      expect(PAPER_SPECIFICATIONS.cream_kdp.caliperMm).toBe(0.0635);
      expect(PAPER_SPECIFICATIONS.white_kdp.caliperMm).toBe(0.0572);
      expect(PAPER_SPECIFICATIONS.color_standard.caliperMm).toBe(0.0572);
      expect(PAPER_SPECIFICATIONS.color_premium.caliperMm).toBe(0.0688);
      expect(PAPER_SPECIFICATIONS.kdy_holmen.caliperMm).toBe(0.055);
    });
  });
});
