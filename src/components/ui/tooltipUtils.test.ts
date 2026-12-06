import { describe, it, expect } from "vitest";
import { calculateTooltipCoords, TooltipRect } from "./tooltipUtils";

describe("tooltipUtils", () => {
  const defaultTrigger: TooltipRect = {
    top: 100,
    left: 200,
    width: 40,
    height: 40,
    bottom: 140,
    right: 240,
  };

  const tooltipSize = { width: 120, height: 50 };
  const viewport = { width: 1024, height: 768 };

  it("calculates top placement centered above trigger", () => {
    const coords = calculateTooltipCoords(defaultTrigger, tooltipSize, "top", viewport.width, viewport.height);
    expect(coords.actualPlacement).toBe("top");
    expect(coords.top).toBe(100 - 50 - 6); // 44
    expect(coords.left).toBe(200 + (40 - 120) / 2); // 160
  });

  it("calculates bottom placement centered below trigger", () => {
    const coords = calculateTooltipCoords(defaultTrigger, tooltipSize, "bottom", viewport.width, viewport.height);
    expect(coords.actualPlacement).toBe("bottom");
    expect(coords.top).toBe(140 + 6); // 146
    expect(coords.left).toBe(160);
  });

  it("flips top to bottom when top edge collides with screen boundary", () => {
    const edgeTrigger: TooltipRect = {
      top: 10,
      left: 100,
      width: 30,
      height: 30,
      bottom: 40,
      right: 130,
    };
    // 10 - 50 - 6 = -46 < 8 -> flips to bottom
    const coords = calculateTooltipCoords(edgeTrigger, tooltipSize, "top", viewport.width, viewport.height);
    expect(coords.actualPlacement).toBe("bottom");
    expect(coords.top).toBe(40 + 6); // 46
  });

  it("flips bottom to top when bottom edge collides with screen boundary", () => {
    const edgeTrigger: TooltipRect = {
      top: 740,
      left: 100,
      width: 30,
      height: 30,
      bottom: 770,
      right: 130,
    };
    // 770 + 50 + 6 > 768 -> flips to top
    const coords = calculateTooltipCoords(edgeTrigger, tooltipSize, "bottom", viewport.width, viewport.height);
    expect(coords.actualPlacement).toBe("top");
    expect(coords.top).toBe(740 - 50 - 6);
  });

  it("flips right to left when right edge collides with screen boundary", () => {
    const edgeTrigger: TooltipRect = {
      top: 300,
      left: 980,
      width: 30,
      height: 30,
      bottom: 330,
      right: 1010,
    };
    // 1010 + 120 + 6 > 1024 -> flips to left
    const coords = calculateTooltipCoords(edgeTrigger, tooltipSize, "right", viewport.width, viewport.height);
    expect(coords.actualPlacement).toBe("left");
  });

  it("clamps left position to avoid overflowing screen boundaries", () => {
    const leftTrigger: TooltipRect = {
      top: 300,
      left: 5,
      width: 20,
      height: 20,
      bottom: 320,
      right: 25,
    };
    const coords = calculateTooltipCoords(leftTrigger, tooltipSize, "top", viewport.width, viewport.height);
    // Unclamped left would be 5 + (20 - 120) / 2 = -45, clamped to 8
    expect(coords.left).toBe(8);
  });

  // Additional tests from fix5.md
  it("selects the side with more available space when neither side fits (vertical)", () => {
    // Small viewport where tip height is 50, but top space is 15px and bottom space is 30px
    const smallViewport = { width: 400, height: 100 };
    const triggerInUpperHalf: TooltipRect = {
      top: 25, // spaceTop = 25 - 8 - 6 = 11px
      left: 50,
      width: 40,
      height: 20,
      bottom: 45, // spaceBottom = 100 - 45 - 8 - 6 = 41px
      right: 90,
    };

    // Requested top, but neither fits (11 < 50 and 41 < 50); bottom has 41px > 11px
    const coords = calculateTooltipCoords(triggerInUpperHalf, tooltipSize, "top", smallViewport.width, smallViewport.height);
    expect(coords.actualPlacement).toBe("bottom");
  });

  it("selects the side with more available space when neither side fits (horizontal)", () => {
    const smallViewport = { width: 120, height: 400 };
    const triggerInRightHalf: TooltipRect = {
      top: 100,
      left: 80, // spaceLeft = 80 - 8 - 6 = 66px
      width: 20,
      height: 20,
      bottom: 120,
      right: 100, // spaceRight = 120 - 100 - 8 - 6 = 6px
    };

    // tip width = 120px. Requested right, but spaceRight=6 < 120 and spaceLeft=66 < 120.
    // spaceLeft has 66px > 6px, so it chooses left
    const coords = calculateTooltipCoords(triggerInRightHalf, tooltipSize, "right", smallViewport.width, smallViewport.height);
    expect(coords.actualPlacement).toBe("left");
  });

  it("handles oversized tooltips larger than viewport width and height", () => {
    const tinyViewport = { width: 100, height: 80 };
    const hugeTip = { width: 300, height: 200 };

    const coords = calculateTooltipCoords(defaultTrigger, hugeTip, "top", tinyViewport.width, tinyViewport.height, 8, 6);
    expect(coords.left).toBeGreaterThanOrEqual(8);
    expect(coords.top).toBeGreaterThanOrEqual(8);
  });

  it("handles negative and off-screen trigger coordinates gracefully", () => {
    const offScreenTrigger: TooltipRect = {
      top: -50,
      left: -100,
      width: 30,
      height: 30,
      bottom: -20,
      right: -70,
    };

    const coords = calculateTooltipCoords(offScreenTrigger, tooltipSize, "top", viewport.width, viewport.height);
    expect(coords.left).toBe(8);
    expect(coords.top).toBe(8);
  });
});
