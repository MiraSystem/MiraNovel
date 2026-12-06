import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { Tag } from "lucide-react";

interface ResearchTagsProps {
  tags: string[];
  onChange: (tags: string[]) => void;
}

export const ResearchTags: React.FC<ResearchTagsProps> = ({ tags, onChange }) => {
  const { t } = useTranslation();
  const [newTag, setNewTag] = useState("");
  const [tagError, setTagError] = useState<string | null>(null);

  const handleAdd = () => {
    const trimmed = newTag.trim();
    if (!trimmed) return;
    if (tags.some((tag) => tag.toLowerCase() === trimmed.toLowerCase())) {
      setTagError(t("entities.duplicateTag", "Dieses Schlagwort existiert bereits."));
      return;
    }
    setTagError(null);
    onChange([...tags, trimmed]);
    setNewTag("");
  };

  const handleRemove = (idx: number) => onChange(tags.filter((_, i) => i !== idx));

  return (
    <div>
      <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-2">
        {t("entities.researchTags", "Schlagworte & Kategorien")}
      </label>
      <div className="flex flex-wrap gap-1.5 mb-2">
        {tags.map((tag, idx) => (
          <span
            key={`${tag}-${idx}`}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs bg-sky-100 dark:bg-sky-950 text-sky-800 dark:text-sky-300 border border-sky-200/50 dark:border-sky-800/50"
          >
            <Tag className="w-3 h-3" /> {tag}
            <button
              type="button"
              onClick={() => handleRemove(idx)}
              aria-label={t("entities.removeTag", "Schlagwort entfernen")}
              className="hover:text-red-500 ml-0.5"
            >
              ×
            </button>
          </span>
        ))}
      </div>
      <div className="flex gap-2">
        <div className="flex-1">
          <input
            type="text"
            value={newTag}
            onChange={(e) => {
              setNewTag(e.target.value);
              if (tagError) setTagError(null);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleAdd();
              }
            }}
            placeholder={t("entities.researchTagPlaceholder", "Neues Schlagwort hinzufügen...")}
            className="w-full text-xs p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200"
          />
          {tagError && <p className="text-[10px] text-rose-500 mt-1">{tagError}</p>}
        </div>
        <button
          type="button"
          onClick={handleAdd}
          className="px-3 py-2 text-xs rounded-lg bg-sky-600 text-white font-medium hover:bg-sky-700 transition-colors h-fit"
        >
          {t("common.add", "Hinzufügen")}
        </button>
      </div>
    </div>
  );
};
