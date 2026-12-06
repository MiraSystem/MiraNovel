/**
 * Atlas-Typdefinitionen für MiraNovel gemäß docs/atlas.md.
 */

export interface StoryTime {
  kind: "absolute" | "relative" | "unknown";
  date?: string;
  time?: string;
  day?: number;
  anchorSceneId?: string;
  offsetMinutes?: number;
  label?: string;
}

export interface AtlasRelationship {
  id: string;
  sourceCharacterId: string;
  targetCharacterId: string;
  relationType: string;
  directed: boolean;
  description?: string;
  validFromSceneId?: string;
  validToSceneId?: string;
  intensity?: number;
  color?: string;
}

export interface StoryEvent {
  id: string;
  title: string;
  time: StoryTime;
  description?: string;
  characterIds: string[];
  locationId?: string;
  sceneIds: string[];
  predecessorEventIds: string[];
}

export interface AtlasMovement {
  id: string;
  characterId: string;
  fromLocationId?: string;
  toLocationId?: string;
  startTime: StoryTime;
  arrivalTime?: StoryTime;
  sceneId?: string;
  transport?: string;
  notes?: string;
}

export interface EntityPosition {
  entityId: string;
  x: number;
  y: number;
}

export interface AtlasData {
  schemaVersion: number;
  relationships: AtlasRelationship[];
  events: StoryEvent[];
  movements: AtlasMovement[];
  positions: EntityPosition[];
  custom: Record<string, string>;
}

export interface AtlasCharacter {
  id: string;
  name: string;
  aliases: string[];
  description: string;
  role: string;
  age?: string;
  gender?: string;
  appearance?: string;
  personality?: string;
  motivation?: string;
  backstory?: string;
  goals?: string;
  conflicts?: string;
  status: string;
  sceneIds: string[];
  povSceneIds: string[];
  relationshipIds: string[];
  image?: string;
  fields: Record<string, string>;
}

export interface AtlasLocation {
  id: string;
  name: string;
  aliases: string[];
  description: string;
  locationType: string;
  parentLocationId?: string;
  characterIds: string[];
  sceneIds: string[];
  image?: string;
  fields: Record<string, string>;
}

export interface AtlasScene {
  id: string;
  title: string;
  order: number;
  povCharacterId?: string;
  povName?: string;
  characterIds: string[];
  settingLocationId?: string;
  settingName?: string;
  time: StoryTime;
  previousSceneId?: string;
  nextSceneId?: string;
  wordCount: number;
}

export interface ContinuityIssue {
  ruleId: string;
  category: "character" | "location" | "time" | "relationship";
  severity: "error" | "warning" | "info";
  message: string;
  entityIds: string[];
  sceneIds: string[];
  suggestion?: string;
}

export interface TimelineEntry {
  id: string;
  kind: "scene" | "event" | "movement";
  title: string;
  time: StoryTime;
  resolvedMinutes?: number;
  characterIds: string[];
  locationId?: string;
  sceneId?: string;
}

export interface AtlasTimeline {
  entries: TimelineEntry[];
  unplacedCount: number;
}

export interface AtlasSnapshot {
  data: AtlasData;
  characters: AtlasCharacter[];
  locations: AtlasLocation[];
  scenes: AtlasScene[];
  timeline: AtlasTimeline;
  issues: ContinuityIssue[];
}

export interface CharacterAppearances {
  characterId: string;
  scenes: AtlasScene[];
  povScenes: AtlasScene[];
}

export interface LocationAppearances {
  locationId: string;
  scenes: AtlasScene[];
  characters: AtlasCharacter[];
}
