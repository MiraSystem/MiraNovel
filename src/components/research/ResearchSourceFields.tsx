import React, { useId } from "react";
import { useTranslation } from "react-i18next";
import { Bookmark, Building, Calendar, Hash, Link } from "lucide-react";
import { ResearchProfile, ResearchSourceType } from "../../types/entityProfiles";
import { ResearchField } from "./ResearchField";
import { FIELD_INPUT_CLASS, FIELD_LABEL_CLASS, SOURCE_TYPE_OPTIONS } from "./researchOptions";

interface ResearchSourceFieldsProps {
  profile: ResearchProfile;
  onUpdate: (patch: Partial<ResearchProfile>) => void;
}

export const ResearchSourceFields: React.FC<ResearchSourceFieldsProps> = ({ profile, onUpdate }) => {
  const { t } = useTranslation();
  const sourceTypeId = useId();

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label htmlFor={sourceTypeId} className={FIELD_LABEL_CLASS}>
            {t("entities.sourceType", "Quellentyp")}
          </label>
          <select
            id={sourceTypeId}
            value={profile.sourceType || "web"}
            onChange={(e) => onUpdate({ sourceType: e.target.value as ResearchSourceType })}
            className={FIELD_INPUT_CLASS}
          >
            {SOURCE_TYPE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {t(opt.i18nKey, opt.fallback)}
              </option>
            ))}
          </select>
        </div>
        <ResearchField
          className="md:col-span-2"
          label={t("entities.sourceUrlOrRef", "URL oder Web-Adresse")}
          inputIcon={Link}
          value={profile.sourceUrlOrRef}
          onChange={(v) => onUpdate({ sourceUrlOrRef: v })}
          placeholder={t("entities.sourceUrlOrRefPlaceholder", "https://... oder Archivstandort")}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
        <ResearchField
          className="md:col-span-2"
          label={t("entities.authorOrOrigin", "Autor(en) oder Institution")}
          value={profile.authorOrOrigin}
          onChange={(v) => onUpdate({ authorOrOrigin: v })}
          placeholder={t("entities.authorOrOriginPlaceholder", "z. B. Dr. Jane Doe / Staatsarchiv")}
        />
        <ResearchField
          label={t("entities.publisher", "Verlag / Herausgeber")}
          labelIcon={Building}
          value={profile.publisher}
          onChange={(v) => onUpdate({ publisher: v })}
          placeholder={t("entities.publisherPlaceholder", "z. B. Beck Verlag")}
        />
        <ResearchField
          label={t("entities.publicationDate", "Erscheinungsjahr / Datum")}
          labelIcon={Calendar}
          value={profile.publicationDate}
          onChange={(v) => onUpdate({ publicationDate: v })}
          placeholder={t("entities.publicationDatePlaceholder", "z. B. 2023 oder 15.04.1989")}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <ResearchField
          label={t("entities.pageRange", "Seitenzahlen / Fundstelle")}
          labelIcon={Bookmark}
          value={profile.pageRangeOrCitation}
          onChange={(v) => onUpdate({ pageRangeOrCitation: v })}
          placeholder={t("entities.pageRangePlaceholder", "z. B. S. 142–158")}
        />
        <ResearchField
          label={t("entities.doiOrIsbn", "ISBN / DOI / Signatur")}
          labelIcon={Hash}
          value={profile.doiOrIsbn}
          onChange={(v) => onUpdate({ doiOrIsbn: v })}
          placeholder={t("entities.doiOrIsbnPlaceholder", "978-3-... oder 10.1000/...")}
        />
        <ResearchField
          label={t("entities.accessDate", "Abrufdatum (Web)")}
          value={profile.accessDate}
          onChange={(v) => onUpdate({ accessDate: v })}
          placeholder={t("entities.accessDatePlaceholder", "z. B. 22.10.2026")}
        />
      </div>
    </>
  );
};
