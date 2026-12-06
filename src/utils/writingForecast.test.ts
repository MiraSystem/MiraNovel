import { describe, it, expect } from "vitest";
import { computeForecast } from "./writingForecast";

describe("computeForecast", () => {
  const fixedToday = new Date("2026-10-30T12:00:00Z");

  it("handles goal already achieved", () => {
    const result = computeForecast({
      remainingWords: 0,
      averageWordsPerDay: 500,
      today: fixedToday,
    });
    expect(result.daysRemaining).toBe(0);
    expect(result.onTrack).toBe(true);
    expect(result.requiredPerDay).toBe(0);
  });

  it("calculates ETA correctly with average speed and no deadline", () => {
    const result = computeForecast({
      remainingWords: 2000,
      averageWordsPerDay: 500,
      today: fixedToday,
    });
    expect(result.daysRemaining).toBe(4);
    expect(result.etaDate).toBe("2026-11-03");
    expect(result.requiredPerDay).toBeNull();
    expect(result.onTrack).toBeNull();
  });

  it("handles zero average words per day without deadline", () => {
    const result = computeForecast({
      remainingWords: 5000,
      averageWordsPerDay: 0,
      today: fixedToday,
    });
    expect(result.daysRemaining).toBeNull();
    expect(result.etaDate).toBeNull();
  });

  it("evaluates deadline correctly: on track", () => {
    // 10 days ahead, need 200/day, avg is 300
    const result = computeForecast({
      remainingWords: 2000,
      averageWordsPerDay: 300,
      deadline: "2026-11-09",
      today: fixedToday,
    });
    expect(result.requiredPerDay).toBe(200);
    expect(result.onTrack).toBe(true);
  });

  it("evaluates deadline correctly: behind schedule", () => {
    // 10 days ahead, need 200/day, avg is 150
    const result = computeForecast({
      remainingWords: 2000,
      averageWordsPerDay: 150,
      deadline: "2026-11-09",
      today: fixedToday,
    });
    expect(result.requiredPerDay).toBe(200);
    expect(result.onTrack).toBe(false);
  });

  it("handles deadline in the past", () => {
    const result = computeForecast({
      remainingWords: 1000,
      averageWordsPerDay: 500,
      deadline: "2026-10-25",
      today: fixedToday,
    });
    expect(result.requiredPerDay).toBe(1000);
    expect(result.onTrack).toBe(false);
  });
});
