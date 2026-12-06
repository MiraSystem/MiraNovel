export type AtlasTabId = "relations" | "characters" | "locations" | "timeline" | "continuity";

export interface AtlasFilterState {
  search: string;
  selectedCharacterId: string | null;
  selectedLocationId: string | null;
  relationTypeFilter: string | null;
}

export const RELATION_COLORS: Record<string, string> = {
  freund: "#10b981", // Grün
  friend: "#10b981",
  feind: "#ef4444",  // Rot
  enemy: "#ef4444",
  familie: "#3b82f6", // Blau
  family: "#3b82f6",
  liebe: "#ec4899",  // Rosa
  love: "#ec4899",
  kollege: "#8b5cf6", // Lila
  colleague: "#8b5cf6",
  neutral: "#64748b", // Grau
};

export function getRelationColor(type: string): string {
  const norm = type.trim().toLowerCase();
  for (const [key, color] of Object.entries(RELATION_COLORS)) {
    if (norm.includes(key)) return color;
  }
  return "#f59e0b"; // Standard: Amber
}
