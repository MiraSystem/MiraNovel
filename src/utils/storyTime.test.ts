import { describe, it, expect } from "vitest";
import {
  normalizeDateToSortable,
  normalizeTimeToMinutes,
  compareTimelineItems,
  formatStoryTime,
  TimelineSceneItem,
} from "./storyTime";
import { BinderNode, DocumentMeta } from "../types/project";

const createItem = (
  id: string,
  order: number,
  storyDate?: string,
  storyTime?: string
): TimelineSceneItem => {
  const node: BinderNode = {
    id,
    parentId: "root",
    order,
    type: "text",
    title: `Szene ${id}`,
    includeInCompile: true,
  };
  const meta: DocumentMeta = {
    nodeId: id,
    synopsis: "",
    notes: "",
    keywords: [],
    targets: {},
    custom: {},
    storyDate,
    storyTime,
  };
  return { node, meta };
};

describe("storyTime Utilities", () => {
  describe("normalizeDateToSortable", () => {
    it("handles ISO dates correctly", () => {
      expect(normalizeDateToSortable("2026-05-15")).toBe("2026-05-15");
      expect(normalizeDateToSortable("2026-5-3")).toBe("2026-05-03");
      expect(normalizeDateToSortable("2026")).toBe("2026-01-01");
    });

    it("normalizes German date format (DD.MM.YYYY)", () => {
      expect(normalizeDateToSortable("15.05.2026")).toBe("2026-05-15");
      expect(normalizeDateToSortable("2.3.2026")).toBe("2026-03-02");
    });

    it("normalizes US date format (MM/DD/YYYY)", () => {
      expect(normalizeDateToSortable("05/15/2026")).toBe("2026-05-15");
      expect(normalizeDateToSortable("3/2/2026")).toBe("2026-03-02");
    });

    it("returns empty string for empty inputs", () => {
      expect(normalizeDateToSortable("")).toBe("");
    });
  });

  describe("normalizeTimeToMinutes", () => {
    it("normalizes 24-hour time strings", () => {
      expect(normalizeTimeToMinutes("09:00")).toBe(9 * 60);
      expect(normalizeTimeToMinutes("14:30")).toBe(14 * 60 + 30);
      expect(normalizeTimeToMinutes("00:00")).toBe(0);
      expect(normalizeTimeToMinutes("23:59")).toBe(23 * 60 + 59);
    });

    it("normalizes 12-hour AM/PM time strings", () => {
      expect(normalizeTimeToMinutes("9:00 AM")).toBe(9 * 60);
      expect(normalizeTimeToMinutes("2:30 pm")).toBe(14 * 60 + 30);
      expect(normalizeTimeToMinutes("12:00 am")).toBe(0); // Midnight
      expect(normalizeTimeToMinutes("12:00 pm")).toBe(12 * 60); // Noon
    });

    it("returns -1 for invalid or empty time strings", () => {
      expect(normalizeTimeToMinutes("")).toBe(-1);
      expect(normalizeTimeToMinutes("Abend")).toBe(-1);
    });
  });

  describe("compareTimelineItems", () => {
    it("correctly sorts heterogeneous date formats chronologically", () => {
      // 2.3.2026 (March 2) should precede 12.01.2026 (Jan 12)? No, Jan 12 precedes March 2!
      // In raw string compare, '12.01.2026' < '2.3.2026'.
      // But '2.3.2026' (March 2) is earlier than '15.3.2026'. In string compare '15' < '2'!
      const march2 = createItem("s1", 100, "2.3.2026");
      const march15 = createItem("s2", 200, "15.03.2026");

      expect(compareTimelineItems(march2, march15)).toBeLessThan(0);
      expect(compareTimelineItems(march15, march2)).toBeGreaterThan(0);
    });

    it("sorts items with dates before items without dates", () => {
      const withDate = createItem("s1", 100, "2026-01-01");
      const withoutDate = createItem("s2", 200);

      expect(compareTimelineItems(withDate, withoutDate)).toBeLessThan(0);
      expect(compareTimelineItems(withoutDate, withDate)).toBeGreaterThan(0);
    });

    it("sorts by time when dates are identical", () => {
      const morning = createItem("s1", 100, "2026-05-01", "09:00");
      const afternoon = createItem("s2", 200, "2026-05-01", "2:30 PM");

      expect(compareTimelineItems(morning, afternoon)).toBeLessThan(0);
      expect(compareTimelineItems(afternoon, morning)).toBeGreaterThan(0);
    });

    it("uses binder order as stable tie-breaker for identical date and time", () => {
      const first = createItem("s1", 100, "2026-05-01", "10:00");
      const second = createItem("s2", 200, "2026-05-01", "10:00");

      expect(compareTimelineItems(first, second)).toBeLessThan(0);
      expect(compareTimelineItems(second, first)).toBeGreaterThan(0);
    });
  });

  describe("formatStoryTime", () => {
    it("formats date and time with separator", () => {
      const meta: DocumentMeta = {
        nodeId: "1",
        synopsis: "",
        notes: "",
        keywords: [],
        targets: {},
        custom: {},
        storyDate: "15.05.2026",
        storyTime: "14:30",
      };
      expect(formatStoryTime(meta)).toBe("15.05.2026 · 14:30");
      expect(formatStoryTime({ ...meta, storyTime: undefined })).toBe("15.05.2026");
      expect(formatStoryTime(null)).toBe("");
    });
  });
});
