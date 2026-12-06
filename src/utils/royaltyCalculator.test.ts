import { describe, it, expect } from "vitest";
import {
  calculateKdpPrintCost,
  calculateKdpRoyalty,
  calculateKdyRoyalty,
  calculateCustomRoyalty,
  calculateRoyaltyProjections,
} from "./royaltyCalculator";

describe("royaltyCalculator", () => {
  describe("calculateKdpPrintCost", () => {
    it("calculates fixed small tier for books under 108 pages", () => {
      expect(calculateKdpPrintCost(50, "EUR", "black_white")).toBe(1.90);
      expect(calculateKdpPrintCost(100, "USD", "black_white")).toBe(2.30);
      expect(calculateKdpPrintCost(80, "GBP", "black_white")).toBe(1.70);
    });

    it("calculates variable per-page costs for books >= 108 pages", () => {
      // 200 pages EUR black_white: 0.85 + 200 * 0.012 = 0.85 + 2.40 = 3.25
      expect(calculateKdpPrintCost(200, "EUR", "black_white")).toBe(3.25);
    });

    it("guards against NaN and non-finite inputs", () => {
      expect(calculateKdpPrintCost(NaN, "EUR")).toBe(1.90); // default min 24 pages
      expect(calculateKdpPrintCost(-10, "EUR")).toBe(1.90);
    });
  });

  describe("calculateKdpRoyalty", () => {
    it("calculates standard 60% and expanded 40% distribution royalties", () => {
      // Price 12.00 €, 200 pages black_white EUR (cost 3.25 €)
      // 60% royalty: 12.00 * 0.60 - 3.25 = 7.20 - 3.25 = 3.95 €
      const result = calculateKdpRoyalty(12.0, 200, "EUR", "black_white");
      expect(result.printCost).toBe(3.25);
      expect(result.royaltyPerBook).toBe(3.95);
      expect(result.minListPrice).toBe(5.42); // 3.25 / 0.60
      expect(result.symbol).toBe("€");
      expect(result.marginPercent).toBe(32.9); // 3.95 / 12.0 * 100
    });

    it("guards against NaN price or pages without throwing or returning NaN", () => {
      const result = calculateKdpRoyalty(NaN, NaN, "EUR");
      expect(Number.isFinite(result.printCost)).toBe(true);
      expect(Number.isFinite(result.royaltyPerBook)).toBe(true);
      expect(result.royaltyPerBook).toBe(0);
    });
  });

  describe("calculateKdyRoyalty", () => {
    it("calculates 50% revenue share for Kitapyurdu KDY", () => {
      const res = calculateKdyRoyalty(100);
      expect(res.royaltyPerBook).toBe(50);
      expect(res.marginPercent).toBe(50.0);
      expect(res.symbol).toBe("₺");
    });

    it("handles 0 or negative or NaN price", () => {
      expect(calculateKdyRoyalty(NaN).royaltyPerBook).toBe(0);
      expect(calculateKdyRoyalty(-50).royaltyPerBook).toBe(0);
    });
  });

  describe("calculateCustomRoyalty & Projections", () => {
    it("computes custom print fee and royalty percentage", () => {
      const res = calculateCustomRoyalty(15.0, 300, {
        fixedBase: 1.5,
        perPage: 0.02,
        royaltyRatePercent: 70,
      });
      // Print cost = 1.5 + 300 * 0.02 = 7.50
      // 70% of 15.0 = 10.50
      // Royalty = 10.50 - 7.50 = 3.00
      expect(res.printCost).toBe(7.50);
      expect(res.royaltyPerBook).toBe(3.00);
    });

    it("projects sales milestones safely", () => {
      const proj = calculateRoyaltyProjections(3.5, 20.0, [100, 500]);
      expect(proj[0].kdpTotal).toBe(350);
      expect(proj[0].kdyTotal).toBe(2000);
    });
  });
});
