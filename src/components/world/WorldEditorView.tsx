import React, { useState, useEffect, useRef, useCallback } from "react";
import { useTranslation } from "react-i18next";
import {
  Globe,
  Sparkles,
  BookOpen,
  AlertTriangle,
  Key,
  Shield,
  Users,
  Wand2,
  Scroll,
  Hourglass,
  Link2,
  Plus,
  X,
  User,
  MapPin,
  Film,
} from "lucide-react";
import { BinderNode, DocumentMeta } from "../../types/project";
import { WorldProfile, WorldCategory, EntityLink } from "../../types/entityProfiles";
import { getWorldProfile, setWorldProfileInMeta } from "../../utils/entityProfiles";

interface WorldEditorViewProps {
  activeNode: BinderNode;
  body: string;
  onChangeBody: (newBody: string) => void;
  meta: DocumentMeta | null;
  onChangeMeta: (newMeta: DocumentMeta) => void;
  onRenameTitle?: (newTitle: string) => void;
}

export const WorldEditorView: React.FC<WorldEditorViewProps> = ({
  activeNode,
  body,
  onChangeBody,
  meta,
  onChangeMeta,
  onRenameTitle,
}) => {
  const { t } = useTranslation();
  const [profile, setProfile] = useState<WorldProfile>(() => getWorldProfile(meta));
  const [activeTab, setActiveTab] = useState<"profile" | "notes">("profile");

  const [localTitle, setLocalTitle] = useState(activeNode.title);
  useEffect(() => {
    setLocalTitle(activeNode.title);
  }, [activeNode.title]);

  const metaRef = useRef(meta);
  metaRef.current = meta;

  const profileRef = useRef(profile);
  profileRef.current = profile;

  const lastSelfSavedProfileJsonRef = useRef<string>(JSON.stringify(profile));

  // Externe Aktualisierungen synchronisieren (z. B. nach asynchronem Laden von der Festplatte)
  useEffect(() => {
    if (!meta?.custom?.worldProfile) return;
    if (meta.nodeId && meta.nodeId !== activeNode.id) return;
    const metaProfileJson = meta.custom.worldProfile;
    if (metaProfileJson !== lastSelfSavedProfileJsonRef.current) {
      lastSelfSavedProfileJsonRef.current = metaProfileJson;
      const incoming = getWorldProfile(meta);
      profileRef.current = incoming;
      setProfile(incoming);
    }
  }, [meta, activeNode.id]);

  // New link form state
  const [newLinkName, setNewLinkName] = useState("");
  const [newLinkType, setNewLinkType] = useState<"character" | "location" | "scene" | "other">("character");
  const [newLinkRole, setNewLinkRole] = useState("");

  const isRoot =
    activeNode.id === "n_world" ||
    (!activeNode.parentId && /welt|schauplatz|world/i.test(activeNode.title));
  const displayTitle = isRoot ? t("binder.world", "Weltenbau") : localTitle;

  const updateProfile = useCallback(
    (patch: Partial<WorldProfile>) => {
      const updated = { ...profileRef.current, ...patch };
      profileRef.current = updated;
      setProfile(updated);

      const serialized = JSON.stringify(updated);
      lastSelfSavedProfileJsonRef.current = serialized;

      const newMeta = setWorldProfileInMeta(metaRef.current, activeNode.id, updated);
      metaRef.current = newMeta;
      onChangeMeta(newMeta);
    },
    [activeNode.id, onChangeMeta]
  );

  const handleAddLink = () => {
    const trimmedName = newLinkName.trim();
    if (!trimmedName) return;

    const newLink: EntityLink = {
      id: `link_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      name: trimmedName,
      type: newLinkType,
      role: newLinkRole.trim() || undefined,
    };

    const currentLinks = profile.linkedEntities || [];
    updateProfile({ linkedEntities: [...currentLinks, newLink] });
    setNewLinkName("");
    setNewLinkRole("");
  };

  const handleRemoveLink = (linkId: string) => {
    const currentLinks = profile.linkedEntities || [];
    updateProfile({
      linkedEntities: currentLinks.filter((l) => l.id !== linkId),
    });
  };

  const currentCategory = (profile.category || "location") as WorldCategory;

  const getDangerColor = (level = 0) => {
    if (level < 30)
      return "text-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800";
    if (level < 70)
      return "text-amber-500 bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800";
    return "text-rose-500 bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800";
  };

  const getCategoryIcon = (cat: WorldCategory) => {
    switch (cat) {
      case "faction":
        return <Users className="w-6 h-6" />;
      case "magic":
        return <Wand2 className="w-6 h-6" />;
      case "lore":
        return <Scroll className="w-6 h-6" />;
      case "era":
        return <Hourglass className="w-6 h-6" />;
      default:
        return <Globe className="w-6 h-6" />;
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-white dark:bg-slate-900 overflow-y-auto">
      {/* Header */}
      <div className="p-6 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
        <div className="w-full flex items-center justify-between">
          <div className="flex items-center gap-3 flex-1 mr-4">
            <div className="w-12 h-12 rounded-xl bg-emerald-100 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 shadow-sm">
              {getCategoryIcon(currentCategory)}
            </div>
            <div className="flex-1 min-w-0">
              <input
                type="text"
                value={displayTitle}
                readOnly={isRoot}
                onChange={(e) => {
                  if (isRoot) return;
                  setLocalTitle(e.target.value);
                  onRenameTitle?.(e.target.value);
                }}
                placeholder={t("entities.worldTitlePlaceholder", "Name des Weltenbau-Elements...")}
                className={`text-2xl font-serif font-bold text-slate-900 dark:text-white bg-transparent w-full focus:outline-none ${
                  isRoot ? "cursor-default select-none" : ""
                }`}
              />
              <p className="text-xs text-slate-500 mt-0.5">
                {t("entities.worldSubtitle", "Schauplätze, Organisationen, Magiesysteme & Zeitalter")}
              </p>
            </div>
          </div>

          <select
            value={currentCategory}
            onChange={(e) => updateProfile({ category: e.target.value as WorldCategory })}
            className="text-xs font-semibold px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer focus:outline-none"
          >
            <option value="location">{t("entities.worldCategories.location", "Schauplatz / Geografie")}</option>
            <option value="faction">{t("entities.worldCategories.faction", "Fraktion & Organisation")}</option>
            <option value="magic">{t("entities.worldCategories.magic", "Magiesystem & Technologie")}</option>
            <option value="lore">{t("entities.worldCategories.lore", "Mythologie & Religion")}</option>
            <option value="era">{t("entities.worldCategories.era", "Zeitalter & Epoche")}</option>
          </select>
        </div>

        {/* Tabs */}
        <div className="w-full flex gap-2 mt-6">
          <button
            type="button"
            onClick={() => setActiveTab("profile")}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg flex items-center gap-1.5 transition-colors ${
              activeTab === "profile"
                ? "bg-emerald-600 text-white shadow-sm"
                : "text-slate-600 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-800"
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" /> {t("entities.worldTabs.profile", "Profil & Merkmale")}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("notes")}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg flex items-center gap-1.5 transition-colors ${
              activeTab === "notes"
                ? "bg-emerald-600 text-white shadow-sm"
                : "text-slate-600 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-800"
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" /> {t("entities.worldTabs.notes", "Hintergrund & Notizen")}
          </button>
        </div>
      </div>

      {/* Main Content Body */}
      <div className="p-6 w-full flex-1">
        {activeTab === "profile" && (
          <div className="space-y-6">
            {/* 1. Category-specific form fields */}
            {currentCategory === "location" && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">
                      {t("entities.locationType", "Typ des Ortes")}
                    </label>
                    <select
                      value={profile.locationType || "settlement"}
                      onChange={(e) => updateProfile({ locationType: e.target.value })}
                      className="w-full text-xs p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200"
                    >
                      <option value="indoor">{t("entities.locationTypes.indoor", "Innenraum / Gebäude")}</option>
                      <option value="settlement">{t("entities.locationTypes.settlement", "Siedlung / Stadt")}</option>
                      <option value="landscape">{t("entities.locationTypes.landscape", "Landschaft / Wildnis")}</option>
                      <option value="realm">{t("entities.locationTypes.realm", "Reich / Region")}</option>
                      <option value="celestial">{t("entities.locationTypes.celestial", "Astral / Kosmisch")}</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">
                      {t("entities.accessibility", "Zugänglichkeit")}
                    </label>
                    <select
                      value={profile.accessibility || "public"}
                      onChange={(e) => updateProfile({ accessibility: e.target.value })}
                      className="w-full text-xs p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200"
                    >
                      <option value="public">{t("entities.accessTypes.public", "Öffentlich zugänglich")}</option>
                      <option value="private">{t("entities.accessTypes.private", "Privat / Bewohnt")}</option>
                      <option value="restricted">{t("entities.accessTypes.restricted", "Sperrgebiet / Bewacht")}</option>
                      <option value="secret">{t("entities.accessTypes.secret", "Geheim / Verborgen")}</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">
                      {t("entities.rulerOrOwner", "Herrscher / Eigentümer")}
                    </label>
                    <input
                      type="text"
                      value={profile.rulerOrOwner || ""}
                      onChange={(e) => updateProfile({ rulerOrOwner: e.target.value })}
                      placeholder={t("entities.rulerOrOwnerPlaceholder", "z. B. Graf von Oakhaven")}
                      className="w-full text-xs p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200"
                    />
                  </div>
                </div>

                {/* Danger Level */}
                <div className={`p-4 rounded-xl border ${getDangerColor(profile.dangerLevel)} space-y-2`}>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5" /> {t("entities.dangerLevel", "Gefahrenstufe")}
                    </span>
                    <span className="text-xs font-bold font-mono">{profile.dangerLevel || 0} %</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={profile.dangerLevel || 0}
                    onChange={(e) => updateProfile({ dangerLevel: parseInt(e.target.value, 10) })}
                    className="w-full accent-emerald-600 dark:accent-emerald-400 cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] text-slate-400">
                    <span>{t("entities.dangerSafe", "Friedlich")}</span>
                    <span>{t("entities.dangerMedium", "Herausfordernd")}</span>
                    <span>{t("entities.dangerDeadly", "Tödlich")}</span>
                  </div>
                </div>

                {/* Atmosphere */}
                <div className="p-4 rounded-xl border border-emerald-100 dark:border-emerald-950/60 bg-emerald-50/30 dark:bg-emerald-950/20 space-y-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                    <Shield className="w-3.5 h-3.5" /> {t("entities.atmosphere", "Atmosphäre, Sinneseindrücke & Gerüche")}
                  </h4>
                  <textarea
                    rows={3}
                    value={profile.atmosphere || ""}
                    onChange={(e) => updateProfile({ atmosphere: e.target.value })}
                    placeholder={t(
                      "entities.atmospherePlaceholder",
                      "Beschreibe Licht, Geräusche, Gerüche und das typische Gefühl an diesem Ort..."
                    )}
                    className="w-full text-xs p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 resize-none focus:outline-none"
                  />
                </div>
              </div>
            )}

            {currentCategory === "faction" && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">
                      {t("entities.factionLeader", "Anführer / Vorstand")}
                    </label>
                    <input
                      type="text"
                      value={profile.factionLeader || ""}
                      onChange={(e) => updateProfile({ factionLeader: e.target.value })}
                      placeholder="z. B. Großmeister Kaelen"
                      className="w-full text-xs p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">
                      {t("entities.factionType", "Organisationstyp")}
                    </label>
                    <input
                      type="text"
                      value={profile.factionType || ""}
                      onChange={(e) => updateProfile({ factionType: e.target.value })}
                      placeholder="z. B. Magiergilde, Widerstand, Kult"
                      className="w-full text-xs p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">
                      {t("entities.factionInfluence", "Einflussbereich")}
                    </label>
                    <input
                      type="text"
                      value={profile.factionInfluence || ""}
                      onChange={(e) => updateProfile({ factionInfluence: e.target.value })}
                      placeholder="z. B. Untergrund, Reichsweit, Global"
                      className="w-full text-xs p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200"
                    />
                  </div>
                </div>

                <div className="p-4 rounded-xl border border-indigo-100 dark:border-indigo-950/60 bg-indigo-50/30 dark:bg-indigo-950/20 space-y-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-800 dark:text-indigo-300">
                    {t("entities.factionIdeology", "Leitmotiv, Kodex & Ideologie")}
                  </h4>
                  <textarea
                    rows={3}
                    value={profile.factionIdeology || ""}
                    onChange={(e) => updateProfile({ factionIdeology: e.target.value })}
                    placeholder="Woran glaubt die Fraktion? Welches Ziel verfolgen ihre Mitglieder?"
                    className="w-full text-xs p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 resize-none focus:outline-none"
                  />
                </div>
              </div>
            )}

            {currentCategory === "magic" && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">
                      {t("entities.magicSource", "Quelle der Kraft / Energie")}
                    </label>
                    <input
                      type="text"
                      value={profile.magicSource || ""}
                      onChange={(e) => updateProfile({ magicSource: e.target.value })}
                      placeholder="z. B. Kristalle, Blut, Ley-Linien"
                      className="w-full text-xs p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">
                      {t("entities.magicRarity", "Verbreitung & Seltenheit")}
                    </label>
                    <input
                      type="text"
                      value={profile.magicRarity || ""}
                      onChange={(e) => updateProfile({ magicRarity: e.target.value })}
                      placeholder="z. B. Alltäglich, Verboten, Einzigartig"
                      className="w-full text-xs p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">
                      {t("entities.magicCostOrLimit", "Preis / Nebenwirkungen")}
                    </label>
                    <input
                      type="text"
                      value={profile.magicCostOrLimit || ""}
                      onChange={(e) => updateProfile({ magicCostOrLimit: e.target.value })}
                      placeholder="z. B. Lebenskraftverlust, Wahnsinn"
                      className="w-full text-xs p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200"
                    />
                  </div>
                </div>
              </div>
            )}

            {(currentCategory === "lore" || currentCategory === "era") && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">
                      {t("entities.loreEra", "Epoche / Zeitalter")}
                    </label>
                    <input
                      type="text"
                      value={profile.loreEra || ""}
                      onChange={(e) => updateProfile({ loreEra: e.target.value })}
                      placeholder="z. B. Das Zweite Zeitalter der Asche"
                      className="w-full text-xs p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">
                      {t("entities.loreSignificance", "Bedeutung für die Romanhandlung")}
                    </label>
                    <input
                      type="text"
                      value={profile.loreSignificance || ""}
                      onChange={(e) => updateProfile({ loreSignificance: e.target.value })}
                      placeholder="z. B. Prophezeiung, Auslöser des Krieges"
                      className="w-full text-xs p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Secrets & Plot Hooks (Common to all categories) */}
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/40 dark:bg-slate-800/30 space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Key className="w-3.5 h-3.5 text-amber-500" />
                <span>{t("entities.secrets", "Geheimnisse & Plot-Hooks")}</span>
              </h4>
              <textarea
                rows={3}
                value={profile.secrets || ""}
                onChange={(e) => updateProfile({ secrets: e.target.value })}
                placeholder={t(
                  "entities.secretsPlaceholder",
                  "Welche verborgenen Wahrheiten weiß der Leser oder die Figuren noch nicht?"
                )}
                className="w-full text-xs p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 resize-none focus:outline-none"
              />
            </div>

            {/* Linked Entities (Characters, Locations, Scenes) */}
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Link2 className="w-3.5 h-3.5 text-indigo-500" />
                <span>{t("entities.linkedEntitiesTitle", "Verknüpfte Figuren, Schauplätze & Szenen")}</span>
              </h4>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {t(
                  "entities.linkedEntitiesDesc",
                  "Verbinde dieses Weltenbau-Element direkt mit deinen Romanfiguren oder Handlungsorten."
                )}
              </p>

              {/* Existing links */}
              {profile.linkedEntities && profile.linkedEntities.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {profile.linkedEntities.map((link) => (
                    <span
                      key={link.id}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs shadow-2xs"
                    >
                      {link.type === "character" && <User className="w-3 h-3 text-amber-500" />}
                      {link.type === "location" && <MapPin className="w-3 h-3 text-emerald-500" />}
                      {link.type === "scene" && <Film className="w-3 h-3 text-indigo-500" />}
                      <span className="font-semibold text-slate-800 dark:text-slate-200">{link.name}</span>
                      {link.role && (
                        <span className="text-[10px] text-slate-400 font-mono">({link.role})</span>
                      )}
                      <button
                        type="button"
                        onClick={() => handleRemoveLink(link.id)}
                        className="text-slate-400 hover:text-red-500 ml-1 cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              {/* Add Link Form */}
              <div className="flex flex-wrap sm:flex-nowrap gap-2 pt-2 border-t border-slate-200/50 dark:border-slate-800/50">
                <select
                  value={newLinkType}
                  onChange={(e) =>
                    setNewLinkType(e.target.value as "character" | "location" | "scene" | "other")
                  }
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1.5 text-xs text-slate-800 dark:text-slate-200"
                >
                  <option value="character">{t("entities.typeChar", "Figur")}</option>
                  <option value="location">{t("entities.typeLocation", "Schauplatz")}</option>
                  <option value="scene">{t("entities.typeScene", "Szene")}</option>
                  <option value="other">{t("entities.typeOther", "Sonstiges")}</option>
                </select>

                <input
                  type="text"
                  value={newLinkName}
                  onChange={(e) => setNewLinkName(e.target.value)}
                  placeholder={t("entities.linkNamePlaceholder", "Name der Figur oder Szene...")}
                  className="flex-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 dark:text-slate-200"
                />

                <input
                  type="text"
                  value={newLinkRole}
                  onChange={(e) => setNewLinkRole(e.target.value)}
                  placeholder={t("entities.linkRolePlaceholder", "Rolle / Beziehung (optional)...")}
                  className="w-40 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 dark:text-slate-200"
                />

                <button
                  type="button"
                  onClick={handleAddLink}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-xs flex items-center gap-1 transition cursor-pointer shrink-0 shadow-xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{t("common.add", "Verknüpfen")}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === "notes" && (
          <div className="space-y-2 h-full flex flex-col">
            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">
              {t("entities.worldNotesLabel", "Ausführliche Dokumentation, Geografie & Zeitleiste")}
            </label>
            <textarea
              rows={16}
              value={body}
              onChange={(e) => onChangeBody(e.target.value)}
              placeholder={t(
                "entities.worldNotesPlaceholder",
                "Verfasse hier historische Hintergründe, Auszüge aus Schriften, Legenden oder Beschreibungen..."
              )}
              className="flex-1 w-full text-sm font-serif leading-relaxed p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-none resize-none"
            />
          </div>
        )}
      </div>
    </div>
  );
};
