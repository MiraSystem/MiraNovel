import React, { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { BinderNode, DocumentMeta } from "../../types/project";
import { useResearchProfile } from "./useResearchProfile";
import { formatCitation } from "./formatCitation";
import { isResearchRoot } from "./isResearchRoot";
import { ResearchTab } from "./researchOptions";
import { ResearchHeader } from "./ResearchHeader";
import { ResearchTabs } from "./ResearchTabs";
import { ResearchSourceFields } from "./ResearchSourceFields";
import { CitationPreview } from "./CitationPreview";
import { ResearchKeyTakeaway } from "./ResearchKeyTakeaway";
import { ResearchTags } from "./ResearchTags";
import { ResearchNotes } from "./ResearchNotes";

interface ResearchEditorViewProps {
  activeNode: BinderNode;
  body: string;
  onChangeBody: (newBody: string) => void;
  meta: DocumentMeta | null;
  onChangeMeta: (newMeta: DocumentMeta) => void;
  onRenameTitle?: (newTitle: string) => void;
}

interface ResearchEditorContentProps extends ResearchEditorViewProps {
  activeTab: ResearchTab;
  onChangeTab: (tab: ResearchTab) => void;
}

const ResearchEditorContent: React.FC<ResearchEditorContentProps> = ({
  activeNode,
  body,
  onChangeBody,
  meta,
  onChangeMeta,
  onRenameTitle,
  activeTab,
  onChangeTab,
}) => {
  const { t } = useTranslation();
  const { profile, updateProfile } = useResearchProfile(activeNode.id, meta, onChangeMeta);
  const isRoot = isResearchRoot(activeNode);

  const citation = useMemo(
    () =>
      formatCitation(profile, activeNode.title, {
        pages: t("entities.citation.pages", "S."),
        accessed: t("entities.citation.accessed", "Abgerufen am"),
        isbnOrRef: t("entities.citation.isbnOrRef", "ISBN/Ref"),
      }),
    [profile, activeNode.title, t],
  );

  return (
    <div className="flex-1 flex flex-col h-full bg-white dark:bg-slate-900 overflow-y-auto">
      <ResearchHeader
        title={activeNode.title}
        isRoot={isRoot}
        status={profile.status}
        onRenameTitle={onRenameTitle}
        onChangeStatus={(status) => updateProfile({ status })}
      >
        <ResearchTabs activeTab={activeTab} onChange={onChangeTab} />
      </ResearchHeader>

      <div className="p-6 w-full flex-1">
        {activeTab === "source" && (
          <div className="space-y-6">
            <ResearchSourceFields profile={profile} onUpdate={updateProfile} />
            <CitationPreview citation={citation} />
            <ResearchKeyTakeaway
              value={profile.keyTakeaway}
              onChange={(keyTakeaway) => updateProfile({ keyTakeaway })}
            />
            <ResearchTags tags={profile.tags || []} onChange={(tags) => updateProfile({ tags })} />
          </div>
        )}
        {activeTab === "notes" && <ResearchNotes body={body} onChangeBody={onChangeBody} />}
      </div>
    </div>
  );
};

/**
 * key = Knoten-ID: Beim Wechsel der Recherche-Notiz wird der Inhalt neu aufgebaut,
 * damit kein Profil, Tag-Eingabe oder Fehlertext vom vorherigen Knoten übrig bleibt.
 * Der aktive Tab bleibt dagegen beim Wechsel erhalten.
 */
export const ResearchEditorView: React.FC<ResearchEditorViewProps> = (props) => {
  const [activeTab, setActiveTab] = useState<ResearchTab>("source");
  return (
    <ResearchEditorContent
      key={props.activeNode.id}
      {...props}
      activeTab={activeTab}
      onChangeTab={setActiveTab}
    />
  );
};
