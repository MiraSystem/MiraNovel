import React, { useEffect, useState, useCallback, useMemo } from "react";
import { atlasApi } from "../../api/atlasApi";
import {
  AtlasRelationship,
  AtlasSnapshot,
  StoryEvent,
} from "../../types/atlas";
import { BinderNode } from "../../types/project";
import { CodexEntry } from "../../types/codex";
import {
  DEFAULT_ATLAS_DATA,
  buildFallbackSnapshot,
  deriveAtlasCharacters,
  deriveAtlasLocations,
  mergeAtlasCharacters,
  mergeAtlasLocations,
} from "../../utils/atlasFrontendSync";
import { AtlasTabId } from "./atlasViewTypes";
import { AtlasHeader } from "./AtlasHeader";
import { AtlasRelationsGraph } from "./AtlasRelationsGraph";
import { AtlasCharactersView } from "./AtlasCharactersView";
import { AtlasLocationsView } from "./AtlasLocationsView";
import { AtlasTimelineView } from "./AtlasTimelineView";
import { AtlasContinuityView } from "./AtlasContinuityView";
import { AtlasRelationshipModal } from "./AtlasRelationshipModal";
import { AtlasEventModal } from "./AtlasEventModal";

interface Props {
  projectPath: string | null;
  onOpenNodeInBinder: (id: string) => void;
  nodes?: BinderNode[];
  codexEntries?: CodexEntry[];
}

export const AtlasView: React.FC<Props> = ({
  projectPath,
  onOpenNodeInBinder,
  nodes = [],
  codexEntries = [],
}) => {
  const [activeTab, setActiveTab] = useState<AtlasTabId>("relations");
  const [snapshot, setSnapshot] = useState<AtlasSnapshot | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Modals
  const [isRelModalOpen, setIsRelModalOpen] = useState(false);
  const [editingRel, setEditingRel] = useState<AtlasRelationship | null>(null);
  const [isEventModalOpen, setIsEventModalOpen] = useState(false);

  // Synchronisation mit den Live-Binder- und Codex-Daten
  const effectiveCharacters = useMemo(() => {
    const rels = snapshot?.data.relationships || [];
    const derived = deriveAtlasCharacters(nodes, codexEntries, rels);
    return mergeAtlasCharacters(derived, snapshot?.characters || []);
  }, [snapshot, nodes, codexEntries]);

  const effectiveLocations = useMemo(() => {
    const derived = deriveAtlasLocations(nodes, codexEntries);
    return mergeAtlasLocations(derived, snapshot?.locations || []);
  }, [snapshot, nodes, codexEntries]);

  const effectiveSnapshot: AtlasSnapshot | null = useMemo(() => {
    if (!snapshot) return buildFallbackSnapshot(effectiveCharacters, effectiveLocations);
    return { ...snapshot, characters: effectiveCharacters, locations: effectiveLocations };
  }, [snapshot, effectiveCharacters, effectiveLocations]);

  const loadData = useCallback(async () => {
    if (!projectPath) return;
    setLoading(true);
    setError(null);
    try {
      const snap = await atlasApi.loadAtlas(projectPath);
      setSnapshot(snap);
    } catch (err) {
      setError(`Atlas konnte nicht verarbeitet werden: ${describeError(err)}`);
    } finally {
      setLoading(false);
    }
  }, [projectPath]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const describeError = (err: unknown): string => {
    if (typeof err === "string") return err;
    if (err instanceof Error) return err.message;
    if (err && typeof err === "object" && "message" in err && typeof (err as { message: unknown }).message === "string") {
      return (err as { message: string }).message;
    }
    try {
      return JSON.stringify(err);
    } catch {
      return String(err);
    }
  };

  const handleSaveRelationship = async (rel: AtlasRelationship): Promise<boolean> => {
    if (!projectPath) return false;
    const baseData = snapshot?.data || DEFAULT_ATLAS_DATA;
    const currentRels = baseData.relationships || [];
    const exists = currentRels.some((r) => r.id === rel.id);
    const updatedRels = exists ? currentRels.map((r) => (r.id === rel.id ? rel : r)) : [...currentRels, rel];

    setLoading(true);
    try {
      const updated = await atlasApi.saveAtlas(projectPath, { ...baseData, relationships: updatedRels });
      setSnapshot(updated);
      return true;
    } catch (err) {
      setError(`Atlas konnte nicht verarbeitet werden: ${describeError(err)}`);
      return false;
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteRelationship = async (relId: string): Promise<void> => {
    if (!projectPath) {
      setError("Kein Projekt geöffnet – Atlas-Speichern nicht möglich.");
      return;
    }
    const baseData = snapshot?.data || DEFAULT_ATLAS_DATA;
    setLoading(true);
    try {
      const updated = await atlasApi.saveAtlas(projectPath, {
        ...baseData,
        relationships: (baseData.relationships || []).filter((r) => r.id !== relId),
      });
      setSnapshot(updated);
    } catch (err) {
      setError(`Atlas konnte nicht verarbeitet werden: ${describeError(err)}`);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveEvent = async (event: StoryEvent): Promise<boolean> => {
    if (!projectPath) return false;
    const baseData = snapshot?.data || DEFAULT_ATLAS_DATA;
    setLoading(true);
    try {
      const updated = await atlasApi.saveAtlas(projectPath, {
        ...baseData,
        events: [...(baseData.events || []), event],
      });
      setSnapshot(updated);
      return true;
    } catch (err) {
      setError(`Atlas konnte nicht verarbeitet werden: ${describeError(err)}`);
      return false;
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden bg-slate-50 dark:bg-neutral-950">
      <AtlasHeader
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        snapshot={effectiveSnapshot}
        loading={loading}
        onRefresh={loadData}
        onAddRelationship={() => {
          setEditingRel(null);
          setIsRelModalOpen(true);
        }}
        onAddEvent={() => setIsEventModalOpen(true)}
      />

      {error && (
        <div className="p-2.5 mx-4 mt-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-600 dark:text-red-400">
          {error}
        </div>
      )}

      <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
        {activeTab === "relations" && (
          <AtlasRelationsGraph
            characters={effectiveCharacters}
            relationships={effectiveSnapshot?.data.relationships || []}
            onSelectCharacter={onOpenNodeInBinder}
            onEditRelationship={(r) => {
              setEditingRel(r);
              setIsRelModalOpen(true);
            }}
            onDeleteRelationship={handleDeleteRelationship}
          />
        )}

        {activeTab === "characters" && (
          <AtlasCharactersView
            characters={effectiveCharacters}
            onOpenCharacterInBinder={onOpenNodeInBinder}
          />
        )}

        {activeTab === "locations" && (
          <AtlasLocationsView
            locations={effectiveLocations}
            onOpenLocationInBinder={onOpenNodeInBinder}
          />
        )}

        {activeTab === "timeline" && (
          <AtlasTimelineView
            timeline={effectiveSnapshot?.timeline || { entries: [], unplacedCount: 0 }}
            characters={effectiveCharacters}
            locations={effectiveLocations}
            onOpenScene={onOpenNodeInBinder}
          />
        )}

        {activeTab === "continuity" && (
          <AtlasContinuityView
            issues={effectiveSnapshot?.issues || []}
            status={loading ? "running" : error ? "failed" : snapshot ? "evaluated" : "untested"}
            onOpenScene={onOpenNodeInBinder}
            onOpenEntity={onOpenNodeInBinder}
          />
        )}
      </div>

      <AtlasRelationshipModal
        isOpen={isRelModalOpen}
        onClose={() => setIsRelModalOpen(false)}
        characters={effectiveCharacters}
        initialRelationship={editingRel}
        onSave={handleSaveRelationship}
      />

      <AtlasEventModal
        isOpen={isEventModalOpen}
        onClose={() => setIsEventModalOpen(false)}
        characters={effectiveCharacters}
        locations={effectiveLocations}
        onSave={handleSaveEvent}
      />
    </div>
  );
};
