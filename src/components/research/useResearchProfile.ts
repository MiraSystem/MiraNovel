import { useCallback, useEffect, useRef, useState } from "react";
import { DocumentMeta } from "../../types/project";
import { ResearchProfile } from "../../types/entityProfiles";
import { getResearchProfile, setResearchProfileInMeta } from "../../utils/entityProfiles";

/** Meta eines anderen Knotens (z. B. noch nicht nachgeladen) wird ignoriert. */
function ownMetaOf(meta: DocumentMeta | null, nodeId: string): DocumentMeta | null {
  if (!meta) return null;
  return !meta.nodeId || meta.nodeId === nodeId ? meta : null;
}

/**
 * Hält das Recherche-Profil eines Knotens.
 * Erwartet, dass die Komponente bei Knotenwechsel neu gemountet wird (key = nodeId).
 */
export function useResearchProfile(
  nodeId: string,
  meta: DocumentMeta | null,
  onChangeMeta: (newMeta: DocumentMeta) => void,
) {
  const ownMeta = ownMetaOf(meta, nodeId);
  const [profile, setProfile] = useState<ResearchProfile>(() => getResearchProfile(ownMeta));

  const profileRef = useRef(profile);
  const metaRef = useRef(ownMeta);
  metaRef.current = ownMeta;
  const lastKnownJsonRef = useRef<string | undefined>(ownMeta?.custom?.researchProfile);

  // Externe Änderungen übernehmen (z. B. asynchrones Laden), eigene Speicherungen ignorieren.
  useEffect(() => {
    const incomingJson = ownMeta?.custom?.researchProfile;
    if (incomingJson === undefined || incomingJson === lastKnownJsonRef.current) return;
    lastKnownJsonRef.current = incomingJson;
    const incoming = getResearchProfile(ownMeta);
    profileRef.current = incoming;
    setProfile(incoming);
  }, [ownMeta]);

  const updateProfile = useCallback(
    (patch: Partial<ResearchProfile>) => {
      const updated = { ...profileRef.current, ...patch };
      profileRef.current = updated;
      setProfile(updated);

      const newMeta = setResearchProfileInMeta(metaRef.current, nodeId, updated);
      metaRef.current = newMeta;
      // Exakt den gespeicherten Wert merken, nicht selbst serialisieren.
      lastKnownJsonRef.current = newMeta.custom?.researchProfile;
      onChangeMeta(newMeta);
    },
    [nodeId, onChangeMeta],
  );

  return { profile, updateProfile };
}
