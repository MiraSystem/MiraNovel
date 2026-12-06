use crate::core::atlas::continuity::{self, ContinuityIssue};
use crate::core::atlas::models::{
    ATLAS_SCHEMA_VERSION, AtlasCharacter, AtlasData, AtlasLocation, Relationship,
};
use crate::core::atlas::services::{
    AtlasTimeline, attach_character_references, attach_location_references, build_scene_index,
    build_timeline, characters_from_entries, locations_from_entries, relationship_ids_by_character,
    scene_service::{self, AtlasScene},
};
use crate::core::error::{CoreError, CoreResult};
use crate::core::io::{CodexIo, ProjectIo, atomic::read_to_string};
use crate::core::models::{CodexCategory, CodexEntry, NodeType};
use serde::{Deserialize, Serialize};
use std::collections::{HashMap, HashSet};
use std::path::{Path, PathBuf};

/// Dateiname der zentralen Atlas-Ergänzungsdaten im Projektordner.
pub const ATLAS_FILE: &str = "atlas.json";

/// Vollständige, aus den zentralen Quellen abgeleitete Atlas-Sicht.
///
/// `data` ist der einzige persistierte Teil. Figuren, Orte und Szenen werden
/// bei jedem Aufruf aus Binder, Codex und Dokumentmetadaten neu aufgebaut.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct AtlasSnapshot {
    pub data: AtlasData,
    pub characters: Vec<AtlasCharacter>,
    pub locations: Vec<AtlasLocation>,
    pub scenes: Vec<AtlasScene>,
    pub timeline: AtlasTimeline,
    pub issues: Vec<ContinuityIssue>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct LegacyMigrationResult {
    /// Anzahl neu angelegter Beziehungen.
    pub migrated: usize,
    pub data: AtlasData,
}

pub struct AtlasRepository;

impl AtlasRepository {
    pub fn atlas_path(project_dir: &Path) -> PathBuf {
        project_dir.join(ATLAS_FILE)
    }

    /// Stellt sicher, dass eine gültige `atlas.json` existiert.
    ///
    /// Es werden ausschließlich leere Strukturen geschrieben; niemals
    /// Beispielentitäten. Vorhandene Dateien bleiben unverändert.
    pub fn ensure(project_dir: &Path) -> CoreResult<bool> {
        let path = Self::atlas_path(project_dir);
        if path.exists() {
            return Ok(false);
        }
        let data = AtlasData::default();
        Self::write_data(&path, &data)?;
        Ok(true)
    }

    fn write_data(path: &Path, data: &AtlasData) -> CoreResult<()> {
        let content = serde_json::to_string_pretty(data)?;
        crate::core::io::atomic::write_atomic_str(path, &content)
    }

    /// Lädt `atlas.json`, migriert ältere Versionen und persistiert die
    /// Migration ausschließlich dann, wenn tatsächlich etwas verändert wurde.
    pub fn load(project_dir: &Path) -> CoreResult<AtlasData> {
        let path = Self::atlas_path(project_dir);
        if !path.exists() {
            return Ok(AtlasData::default());
        }

        let raw = read_to_string(&path)?;
        let data: AtlasData =
            serde_json::from_str(&raw).map_err(|error| CoreError::InvalidProject {
                path: path.display().to_string(),
                message: format!("Ungültige atlas.json: {error}"),
            })?;

        if data.schema_version > ATLAS_SCHEMA_VERSION {
            return Err(CoreError::UnsupportedVersion {
                found: data.schema_version,
                supported: ATLAS_SCHEMA_VERSION,
            });
        }

        let (migrated, changed) = data.migrate();
        if changed {
            Self::write_data(&path, &migrated)?;
        }
        Ok(migrated)
    }

    /// Validiert und speichert die Atlas-Daten atomar.
    ///
    /// Die übergebenen Daten werden nicht mutiert. IDs bleiben unverändert;
    /// lediglich vollständig fehlende Pflicht-IDs werden wie bei der Migration
    /// ergänzt.
    pub fn save(project_dir: &Path, data: &AtlasData) -> CoreResult<AtlasData> {
        let mut normalized = data.clone();
        if normalized.schema_version == 0 {
            normalized.schema_version = ATLAS_SCHEMA_VERSION;
        }
        normalized.normalize();

        let errors = normalized.validate();
        if !errors.is_empty() {
            return Err(CoreError::InvalidProject {
                path: Self::atlas_path(project_dir).display().to_string(),
                message: errors.join(" "),
            });
        }

        normalized.touch();
        Self::write_data(&Self::atlas_path(project_dir), &normalized)?;
        Ok(normalized)
    }

    /// Baut die zentrale Sicht aus Codex, Binder und Dokumentmetadaten.
    pub fn snapshot(project_dir: &Path) -> CoreResult<AtlasSnapshot> {
        Self::ensure(project_dir)?;
        let data = Self::load(project_dir)?;
        let entries = Self::unified_entries(project_dir)?;
        let scenes = build_scene_index(project_dir)?;

        let mut characters = characters_from_entries(&entries);
        let relationship_map = relationship_ids_by_character(&data.relationships);
        attach_character_references(&mut characters, &scenes, &relationship_map);

        let mut locations = locations_from_entries(&entries);
        attach_location_references(&mut locations, &scenes);

        let issues = continuity::run(
            &characters,
            &locations,
            &scenes,
            &data.relationships,
            &data.events,
            &data.movements,
        );
        let timeline = build_timeline(scenes.clone(), data.events.clone(), data.movements.clone());

        Ok(AtlasSnapshot {
            data,
            characters,
            locations,
            scenes,
            timeline,
            issues,
        })
    }

    pub fn run_continuity_check(project_dir: &Path) -> CoreResult<Vec<ContinuityIssue>> {
        Ok(Self::snapshot(project_dir)?.issues)
    }

    pub fn character_appearances(
        project_dir: &Path,
        character_id: &str,
    ) -> CoreResult<crate::core::atlas::services::CharacterAppearances> {
        let snapshot = Self::snapshot(project_dir)?;
        let character = snapshot
            .characters
            .into_iter()
            .find(|character| character.id == character_id)
            .ok_or_else(|| CoreError::NodeNotFound(character_id.to_string()))?;
        Ok(crate::core::atlas::services::character_appearances(
            character,
            &snapshot.scenes,
        ))
    }

    pub fn location_appearances(
        project_dir: &Path,
        location_id: &str,
    ) -> CoreResult<crate::core::atlas::services::LocationAppearances> {
        let snapshot = Self::snapshot(project_dir)?;
        let location = snapshot
            .locations
            .into_iter()
            .find(|location| location.id == location_id)
            .ok_or_else(|| CoreError::NodeNotFound(location_id.to_string()))?;
        Ok(crate::core::atlas::services::location_appearances(
            location,
            &snapshot.scenes,
        ))
    }

    pub fn timeline(project_dir: &Path) -> CoreResult<AtlasTimeline> {
        Ok(Self::snapshot(project_dir)?.timeline)
    }

    /// Liefert alle Eigennamen aus der zentralen Atlas-Quelle für das Lektorat.
    ///
    /// Dazu gehören Figurennamen, Aliase/Spitznamen, Ortsnamen, übrige
    /// Codex-Einträge und ausdrücklich gespeicherte Zusatzbegriffe
    /// (`custom.properNames`). Es wird keine zweite Namensdatenbank angelegt.
    pub fn proper_names(project_dir: &Path) -> CoreResult<Vec<String>> {
        let entries = Self::unified_entries(project_dir)?;
        let data = Self::load(project_dir)?;

        let mut names: HashSet<String> = HashSet::new();
        for entry in &entries {
            for name in entry.all_names() {
                let trimmed = name.trim();
                if !trimmed.is_empty() {
                    names.insert(trimmed.to_string());
                }
            }
        }

        if let Some(value) = data.custom.get("properNames") {
            match value {
                serde_json::Value::Array(values) => {
                    for value in values {
                        if let Some(name) = value.as_str() {
                            let trimmed = name.trim();
                            if !trimmed.is_empty() {
                                names.insert(trimmed.to_string());
                            }
                        }
                    }
                }
                serde_json::Value::String(raw) => {
                    for name in raw.split([',', ';', '\n']) {
                        let trimmed = name.trim();
                        if !trimmed.is_empty() {
                            names.insert(trimmed.to_string());
                        }
                    }
                }
                _ => {}
            }
        }

        let mut names: Vec<String> = names.into_iter().collect();
        names.sort_by(|a, b| {
            a.to_lowercase()
                .cmp(&b.to_lowercase())
                .then_with(|| a.cmp(b))
        });
        Ok(names)
    }

    /// Migriert ausschließlich Altbeziehungen aus Codex-Referenzen und
    /// Figurenprofilen. Bestehende Atlas-Daten und Legacy-Daten werden nicht
    /// gelöscht. Der Vorgang ist idempotent.
    pub fn migrate_legacy_relationships(project_dir: &Path) -> CoreResult<LegacyMigrationResult> {
        Self::ensure(project_dir)?;
        let mut data = Self::load(project_dir)?;
        let entries = Self::unified_entries(project_dir)?;

        let characters: Vec<&CodexEntry> = entries
            .iter()
            .filter(|entry| entry.category().is_character())
            .collect();
        let character_ids: HashSet<&str> = characters.iter().map(|entry| entry.id()).collect();
        let mut known_keys: HashSet<String> = data
            .relationships
            .iter()
            .map(Relationship::duplicate_key)
            .collect();
        let mut migrated = 0usize;

        let mut push_relationship = |source_id: &str,
                                     target_id: &str,
                                     relation_type: Option<&str>,
                                     notes: Option<&str>,
                                     strength: Option<f64>,
                                     directed: bool| {
            if source_id == target_id
                || !character_ids.contains(source_id)
                || !character_ids.contains(target_id)
            {
                return;
            }

            let mut relationship = Relationship::new(
                source_id,
                target_id,
                relation_type
                    .map(str::trim)
                    .filter(|value| !value.is_empty())
                    .unwrap_or("neutral"),
            );
            relationship.description = notes.unwrap_or_default().trim().to_string();
            relationship.directed = directed;
            relationship.intensity = strength;

            if known_keys.insert(relationship.duplicate_key()) {
                data.relationships.push(relationship);
                migrated += 1;
            }
        };

        // 1. Codex-Referenzen (bisherige Figurenbeziehungen im Frontend).
        for entry in &characters {
            for reference in entry.references() {
                push_relationship(
                    entry.id(),
                    &reference.target_id,
                    reference.relation_type.as_deref(),
                    reference.notes.as_deref(),
                    None,
                    false,
                );
            }
        }

        // 2. Figurenprofile in docs/*.meta.json.
        if let Ok((_, binder)) = ProjectIo::open_project(project_dir) {
            for node in binder
                .nodes
                .iter()
                .filter(|node| node.node_type == NodeType::Text)
                .filter(|node| {
                    !scene_service::is_node_in_trash(&binder.nodes, node)
                        && scene_service::section_for_node(&binder.nodes, node)
                            == scene_service::AtlasSection::Characters
                })
            {
                let Ok(Some(meta)) = ProjectIo::load_document_meta(project_dir, &node.id) else {
                    continue;
                };
                let Some(raw_profile) = meta.custom.get("characterProfile") else {
                    continue;
                };
                let Ok(profile) = serde_json::from_str::<serde_json::Value>(raw_profile) else {
                    continue;
                };
                let Some(relationships) = profile
                    .get("relationships")
                    .and_then(|value| value.as_array())
                else {
                    continue;
                };

                for legacy in relationships {
                    let source_id = legacy
                        .get("sourceCharacterId")
                        .and_then(|value| value.as_str())
                        .unwrap_or(&node.id);
                    let target_id = legacy
                        .get("targetCharacterId")
                        .and_then(|value| value.as_str())
                        .filter(|value| !value.trim().is_empty());
                    let target_name = legacy
                        .get("targetCharacterName")
                        .and_then(|value| value.as_str())
                        .unwrap_or_default();

                    let resolved_target = target_id
                        .map(str::to_string)
                        .or_else(|| Self::resolve_character_id(&characters, target_name));

                    let Some(target) = resolved_target else {
                        continue;
                    };

                    let reverse = legacy
                        .get("reverseRelationType")
                        .and_then(|value| value.as_str())
                        .filter(|value| !value.trim().is_empty());
                    let bidirectional = legacy
                        .get("bidirectional")
                        .and_then(|value| value.as_bool())
                        .unwrap_or(false);
                    let relation_type = legacy.get("relationType").and_then(|value| value.as_str());
                    let description = legacy.get("description").and_then(|value| value.as_str());
                    let strength = legacy.get("strength").and_then(|value| value.as_f64());

                    push_relationship(
                        source_id,
                        &target,
                        relation_type,
                        description,
                        strength,
                        false,
                    );

                    if bidirectional {
                        push_relationship(
                            &target,
                            source_id,
                            reverse.or(relation_type),
                            description,
                            strength,
                            false,
                        );
                    }
                }
            }
        }

        if migrated > 0 {
            data = Self::save(project_dir, &data)?;
        }

        Ok(LegacyMigrationResult { migrated, data })
    }

    fn resolve_character_id(characters: &[&CodexEntry], name: &str) -> Option<String> {
        let target = name.trim().to_lowercase();
        if target.is_empty() {
            return None;
        }
        characters
            .iter()
            .find(|entry| {
                entry
                    .all_names()
                    .iter()
                    .any(|candidate| candidate.trim().to_lowercase() == target)
            })
            .map(|entry| entry.id().to_string())
    }

    /// Führt Binder-Figuren/-Orte und Codex-Einträge zu derselben zentralen
    /// Sicht zusammen, die auch das Frontend über `buildUnifiedEntities` nutzt.
    ///
    /// Der Binder bestimmt Existenz und Titel; der Codex liefert Aliase,
    /// Bilder, Tags, Felder, Referenzen und Langtext. Reine Codex-Einträge
    /// bleiben erhalten. Papierkorb-Einträge werden nicht als aktiv geliefert.
    pub fn unified_entries(project_dir: &Path) -> CoreResult<Vec<CodexEntry>> {
        let (_, binder) = ProjectIo::open_project(project_dir)?;
        let codex = CodexIo::list_entries(project_dir)?;

        let trashed_ids: HashSet<String> = binder
            .nodes
            .iter()
            .filter(|node| scene_service::is_node_in_trash(&binder.nodes, node))
            .map(|node| node.id.clone())
            .collect();

        let by_id: HashMap<String, CodexEntry> = codex
            .iter()
            .map(|entry| (entry.id().to_string(), entry.clone()))
            .collect();

        let mut result = Vec::new();
        let mut handled_ids: HashSet<String> = HashSet::new();
        let mut handled_names: HashSet<String> = HashSet::new();

        for node in binder
            .nodes
            .iter()
            .filter(|node| node.node_type != NodeType::Folder && node.parent_id.is_some())
        {
            if scene_service::is_node_in_trash(&binder.nodes, node) {
                continue;
            }
            let section = scene_service::section_for_node(&binder.nodes, node);
            if section != scene_service::AtlasSection::Characters
                && section != scene_service::AtlasSection::World
            {
                continue;
            }
            let title = node.title.trim();
            if title.is_empty() || node.id == "n_chars" || node.id == "n_world" {
                continue;
            }

            let existing = by_id.get(&node.id).cloned().or_else(|| {
                codex
                    .iter()
                    .find(|entry| {
                        let category_ok = if section == scene_service::AtlasSection::Characters {
                            entry.category().is_character()
                        } else {
                            true
                        };
                        category_ok && entry.name().trim().eq_ignore_ascii_case(title)
                    })
                    .cloned()
            });

            let category = if section == scene_service::AtlasSection::Characters {
                CodexCategory::Character
            } else {
                match existing.as_ref().map(CodexEntry::category) {
                    Some(category) if !category.is_character() => category.clone(),
                    _ => CodexCategory::Location,
                }
            };

            let entry = Self::merge_entry(node.id.clone(), title, category, existing);
            handled_ids.insert(node.id.clone());
            if let Some(original) = by_id.get(&node.id) {
                handled_ids.insert(original.id().to_string());
            }
            handled_names.insert(title.to_lowercase());
            result.push(entry);
        }

        for entry in codex {
            if trashed_ids.contains(entry.id()) || handled_ids.contains(entry.id()) {
                continue;
            }
            if handled_names.contains(&entry.name().trim().to_lowercase()) {
                continue;
            }
            handled_ids.insert(entry.id().to_string());
            result.push(entry);
        }

        result.sort_by(|a, b| {
            a.name()
                .to_lowercase()
                .cmp(&b.name().to_lowercase())
                .then_with(|| a.id().cmp(b.id()))
        });
        Ok(result)
    }

    fn merge_entry(
        id: String,
        name: &str,
        category: CodexCategory,
        existing: Option<CodexEntry>,
    ) -> CodexEntry {
        match existing {
            Some(existing) => CodexEntry {
                frontmatter: crate::core::models::CodexFrontmatter {
                    id,
                    category,
                    name: name.to_string(),
                    aliases: existing.frontmatter.aliases,
                    image: existing.frontmatter.image,
                    tags: existing.frontmatter.tags,
                    fields: existing.frontmatter.fields,
                    dynamic_fields: existing.frontmatter.dynamic_fields,
                    related_entry_ids: existing.frontmatter.related_entry_ids,
                    references: existing.frontmatter.references,
                },
                body: existing.body,
            },
            None => {
                let mut entry = CodexEntry::new(name, category);
                entry.frontmatter.id = id;
                entry
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::core::models::{Binder, BinderNode, Project};

    fn temp_project() -> tempfile::TempDir {
        let dir = tempfile::tempdir().expect("tempdir");
        let project = Project::new("Test", None);
        let mut binder = Binder::new_default_manuscript();
        let characters_root = binder
            .nodes
            .iter()
            .find(|node| node.title.contains("Figuren"))
            .map(|node| node.id.clone())
            .expect("characters root");
        let world_root = binder
            .nodes
            .iter()
            .find(|node| node.title.contains("Weltenbau"))
            .map(|node| node.id.clone())
            .expect("world root");

        let mut character = BinderNode::new_text("Anna", Some(characters_root), 1);
        character.id = "anna".to_string();
        binder.nodes.push(character);
        let mut location = BinderNode::new_text("Berlin", Some(world_root), 1);
        location.id = "berlin".to_string();
        binder.nodes.push(location);

        ProjectIo::save_project_config(dir.path(), &project).expect("project");
        ProjectIo::save_binder(dir.path(), &binder).expect("binder");
        dir
    }

    #[test]
    fn empty_project_gets_empty_atlas_without_sample_data() {
        let dir = tempfile::tempdir().expect("tempdir");
        ProjectIo::save_project_config(dir.path(), &Project::new("Leer", None)).expect("project");
        ProjectIo::save_binder(dir.path(), &Binder::new_default_manuscript()).expect("binder");

        let snapshot = AtlasRepository::snapshot(dir.path()).expect("snapshot");
        assert!(snapshot.data.is_empty());
        assert!(snapshot.characters.is_empty());
        assert!(snapshot.locations.is_empty());
        assert!(AtlasRepository::atlas_path(dir.path()).exists());
    }

    #[test]
    fn binder_entities_are_merged_without_second_database() {
        let dir = temp_project();
        let snapshot = AtlasRepository::snapshot(dir.path()).expect("snapshot");
        assert_eq!(snapshot.characters.len(), 1);
        assert_eq!(snapshot.characters[0].id, "anna");
        assert_eq!(snapshot.characters[0].name, "Anna");
        assert_eq!(snapshot.locations.len(), 1);
        assert_eq!(snapshot.locations[0].id, "berlin");
    }

    #[test]
    fn save_roundtrip_preserves_relationships_and_positions() {
        let dir = temp_project();
        let mut data = AtlasData::default();
        let mut relationship = Relationship::new("anna", "berlin", "friend");
        relationship.id = "rel1".into();
        data.relationships.push(relationship);
        data.positions
            .push(crate::core::atlas::models::NodePosition::new(
                "anna", 12.0, 42.0,
            ));
        data.custom.insert(
            "properNames".into(),
            serde_json::json!(["Miranovel", "Zauberwald"]),
        );

        AtlasRepository::save(dir.path(), &data).expect("save");
        let loaded = AtlasRepository::load(dir.path()).expect("load");
        assert_eq!(loaded.relationships.len(), 1);
        assert_eq!(loaded.relationships[0].id, "rel1");
        assert_eq!(loaded.positions.len(), 1);
        assert!(
            AtlasRepository::proper_names(dir.path())
                .expect("names")
                .contains(&"Zauberwald".to_string())
        );
    }

    #[test]
    fn legacy_migration_is_idempotent_and_keeps_legacy_data() {
        let dir = temp_project();
        let mut entry = CodexEntry::new("Anna", CodexCategory::Character);
        entry.frontmatter.id = "anna".into();
        entry.frontmatter.references = Some(vec![crate::core::models::CodexReference {
            target_id: "berlin".into(),
            relation_type: Some("friend".into()),
            notes: Some("alte Referenz".into()),
        }]);
        CodexIo::save_entry(dir.path(), &entry).expect("codex");
        let mut berlin = CodexEntry::new("Berlin", CodexCategory::Location);
        berlin.frontmatter.id = "berlin".into();
        CodexIo::save_entry(dir.path(), &berlin).expect("codex");

        let first = AtlasRepository::migrate_legacy_relationships(dir.path()).expect("migrate");
        // Berlin ist ein Ort, keine Figur: Die alte Referenz wird nicht als
        // Figurenbeziehung migriert und bleibt im Codex unverändert.
        assert_eq!(first.migrated, 0);
        let second = AtlasRepository::migrate_legacy_relationships(dir.path()).expect("migrate");
        assert_eq!(second.migrated, 0);
    }

    #[test]
    fn future_schema_is_rejected_without_overwrite() {
        let dir = temp_project();
        let raw = r#"{"schemaVersion":999,"relationships":[]}"#;
        std::fs::write(AtlasRepository::atlas_path(dir.path()), raw).expect("write");
        assert!(AtlasRepository::load(dir.path()).is_err());
        assert_eq!(
            std::fs::read_to_string(AtlasRepository::atlas_path(dir.path())).expect("read"),
            raw
        );
    }

    #[test]
    fn scenes_are_loaded_from_manuscript_only() {
        let dir = temp_project();
        let snapshot = AtlasRepository::snapshot(dir.path()).expect("snapshot");
        assert_eq!(snapshot.scenes.len(), 2);
        assert!(snapshot.scenes.iter().all(|scene| !scene.title.is_empty()));
    }
}
