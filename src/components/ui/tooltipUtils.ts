export type TooltipPlacement = "top" | "bottom" | "left" | "right";

export interface TooltipRect {
  top: number;
  left: number;
  width: number;
  height: number;
  bottom: number;
  right: number;
}

export interface TooltipCoords {
  top: number;
  left: number;
  actualPlacement: TooltipPlacement;
}

export function calculateTooltipCoords(
  trigger: TooltipRect,
  tip: { width: number; height: number },
  requestedPlacement: TooltipPlacement = "top",
  viewportWidth: number,
  viewportHeight: number,
  margin: number = 8,
  gap: number = 6
): TooltipCoords {
  const spaceTop = trigger.top - margin - gap;
  const spaceBottom = viewportHeight - trigger.bottom - margin - gap;
  const spaceLeft = trigger.left - margin - gap;
  const spaceRight = viewportWidth - trigger.right - margin - gap;

  let targetPlacement = requestedPlacement;

  // Collision checks, flipping, and selecting the side with more available room
  if (requestedPlacement === "top") {
    if (spaceTop < tip.height) {
      if (spaceBottom >= tip.height) {
        targetPlacement = "bottom";
      } else {
        // Neither side has enough room: pick the side with more space
        targetPlacement = spaceBottom > spaceTop ? "bottom" : "top";
      }
    }
  } else if (requestedPlacement === "bottom") {
    if (spaceBottom < tip.height) {
      if (spaceTop >= tip.height) {
        targetPlacement = "top";
      } else {
        // Neither side has enough room: pick the side with more space
        targetPlacement = spaceTop > spaceBottom ? "top" : "bottom";
      }
    }
  } else if (requestedPlacement === "left") {
    if (spaceLeft < tip.width) {
      if (spaceRight >= tip.width) {
        targetPlacement = "right";
      } else {
        // Neither side has enough room: pick the side with more space
        targetPlacement = spaceRight > spaceLeft ? "right" : "left";
      }
    }
  } else if (requestedPlacement === "right") {
    if (spaceRight < tip.width) {
      if (spaceLeft >= tip.width) {
        targetPlacement = "left";
      } else {
        // Neither side has enough room: pick the side with more space
        targetPlacement = spaceLeft > spaceRight ? "left" : "right";
      }
    }
  }

  let top = 0;
  let left = 0;

  if (targetPlacement === "top") {
    top = trigger.top - tip.height - gap;
    left = trigger.left + (trigger.width - tip.width) / 2;
  } else if (targetPlacement === "bottom") {
    top = trigger.bottom + gap;
    left = trigger.left + (trigger.width - tip.width) / 2;
  } else if (targetPlacement === "left") {
    top = trigger.top + (trigger.height - tip.height) / 2;
    left = trigger.left - tip.width - gap;
  } else {
    // right
    top = trigger.top + (trigger.height - tip.height) / 2;
    left = trigger.right + gap;
  }

  // Viewport edge clamping, safely handling oversized tooltips and small viewports
  const minLeft = Math.max(0, margin);
  const maxLeft = Math.max(minLeft, viewportWidth - tip.width - margin);
  left = Math.max(minLeft, Math.min(left, maxLeft));

  const minTop = Math.max(0, margin);
  const maxTop = Math.max(minTop, viewportHeight - tip.height - margin);
  top = Math.max(minTop, Math.min(top, maxTop));

  // Keep actualPlacement consistent with final clamped coordinates
  let actualPlacement = targetPlacement;
  if (targetPlacement === "top" && top >= trigger.bottom) {
    actualPlacement = "bottom";
  } else if (targetPlacement === "bottom" && top + tip.height <= trigger.top) {
    actualPlacement = "top";
  } else if (targetPlacement === "left" && left >= trigger.right) {
    actualPlacement = "right";
  } else if (targetPlacement === "right" && left + tip.width <= trigger.left) {
    actualPlacement = "left";
  }

  return { top, left, actualPlacement };
}
