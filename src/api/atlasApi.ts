import { invoke } from "@tauri-apps/api/core";
import {
  AtlasData,
  AtlasMovement,
  AtlasSnapshot,
  AtlasTimeline,
  CharacterAppearances,
  ContinuityIssue,
  LocationAppearances,
  StoryEvent,
} from "../types/atlas";
import { isTauri } from "../components/settings/isTauri";

export const atlasApi = {
  async loadAtlas(projectDir: string): Promise<AtlasSnapshot> {
    if (!isTauri()) {
      return {
        data: {
          schemaVersion: 1,
          relationships: [],
          events: [],
          movements: [],
          positions: [],
          custom: {},
        },
        characters: [],
        locations: [],
        scenes: [],
        timeline: { entries: [], unplacedCount: 0 },
        issues: [],
      };
    }
    return invoke<AtlasSnapshot>("load_atlas", { projectDir });
  },

  async saveAtlas(projectDir: string, data: AtlasData): Promise<AtlasSnapshot> {
    if (!isTauri()) {
      return {
        data,
        characters: [],
        locations: [],
        scenes: [],
        timeline: { entries: [], unplacedCount: 0 },
        issues: [],
      };
    }
    return invoke<AtlasSnapshot>("save_atlas", { projectDir, data });
  },

  async runContinuityCheck(projectDir: string): Promise<ContinuityIssue[]> {
    if (!isTauri()) return [];
    return invoke<ContinuityIssue[]>("run_continuity_check", { projectDir });
  },

  async getCharacterAppearances(projectDir: string, characterId: string): Promise<CharacterAppearances> {
    if (!isTauri()) return { characterId, scenes: [], povScenes: [] };
    return invoke<CharacterAppearances>("get_character_appearances", { projectDir, characterId });
  },

  async getLocationAppearances(projectDir: string, locationId: string): Promise<LocationAppearances> {
    if (!isTauri()) return { locationId, scenes: [], characters: [] };
    return invoke<LocationAppearances>("get_location_appearances", { projectDir, locationId });
  },

  async getAtlasTimeline(projectDir: string): Promise<AtlasTimeline> {
    if (!isTauri()) return { entries: [], unplacedCount: 0 };
    return invoke<AtlasTimeline>("get_atlas_timeline", { projectDir });
  },

  async listAtlasNames(projectDir: string): Promise<string[]> {
    if (!isTauri()) return [];
    return invoke<string[]>("list_atlas_names", { projectDir });
  },

  async createStoryEvent(projectDir: string, event: StoryEvent): Promise<AtlasSnapshot> {
    if (!isTauri()) throw new Error("Nur in Desktop-App verfügbar");
    return invoke<AtlasSnapshot>("create_story_event", { projectDir, event });
  },

  async createMovement(projectDir: string, movement: AtlasMovement): Promise<AtlasSnapshot> {
    if (!isTauri()) throw new Error("Nur in Desktop-App verfügbar");
    return invoke<AtlasSnapshot>("create_movement", { projectDir, movement });
  },
};
