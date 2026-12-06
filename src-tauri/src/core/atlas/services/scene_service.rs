use crate::core::atlas::models::{AtlasCharacter, AtlasLocation, StoryTime};
use crate::core::error::CoreResult;
use crate::core::io::ProjectIo;
use crate::core::models::{BinderNode, DocumentMeta, NodeType};
use serde::{Deserialize, Serialize};
use std::collections::HashSet;
use std::path::Path;

/// Bereich, zu dem ein Binder-Knoten gehört.
///
/// Die Erkennung spiegelt bewusst die bestehende Frontend-Logik aus
/// `binderOperations.getNodeSectionType`, damit Binder, Inspector, Zeitachse
/// und Atlas dieselben Szenen als Manuskript behandeln.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum AtlasSection {
    Manuscript,
    Characters,
    World,
    Research,
    Trash,
}

fn root_for_node<'a>(nodes: &'a [BinderNode], node: &'a BinderNode) -> &'a BinderNode {
    let mut current = node;
    let mut visited = HashSet::new();
    while let Some(parent_id) = current.parent_id.as_deref() {
        if !visited.insert(current.id.clone()) {
            break;
        }
        match nodes.iter().find(|candidate| candidate.id == parent_id) {
            Some(parent) => current = parent,
            None => break,
        }
    }
    current
}

pub fn section_for_node(nodes: &[BinderNode], node: &BinderNode) -> AtlasSection {
    let root = root_for_node(nodes, node);
    let title = root.title.to_lowercase();

    if root.node_type == NodeType::Trash
        || root.id == "n_trash"
        || title.contains("papierkorb")
        || title.contains("trash")
    {
        return AtlasSection::Trash;
    }
    if root.id == "n_ms"
        || root.id == "n_manuscript"
        || title.contains("manuskript")
        || title.contains("manuscript")
    {
        return AtlasSection::Manuscript;
    }
    if root.id == "n_chars"
        || title.contains("figur")
        || title.contains("charakt")
        || title.contains("character")
    {
        return AtlasSection::Characters;
    }
    if root.id == "n_world"
        || title.contains("welt")
        || title.contains("schauplatz")
        || title.contains("world")
    {
        return AtlasSection::World;
    }
    if root.id == "n_res"
        || root.id == "n_research"
        || root.node_type == NodeType::Research
        || title.contains("recherche")
        || title.contains("notiz")
        || title.contains("research")
    {
        return AtlasSection::Research;
    }

    AtlasSection::Manuscript
}

pub fn is_node_in_trash(nodes: &[BinderNode], node: &BinderNode) -> bool {
    let mut current = Some(node);
    let mut visited = HashSet::new();

    while let Some(candidate) = current {
        if !visited.insert(candidate.id.clone()) {
            return false;
        }
        if candidate.node_type == NodeType::Trash {
            return true;
        }
        current = candidate
            .parent_id
            .as_deref()
            .and_then(|id| nodes.iter().find(|n| n.id == id));
    }

    false
}

/// Liefert alle Manuskript-Szenen in echter Binder-Reihenfolge (Tiefensuche,
/// jeweils nach `order` sortiert). Papierkorb und sonstige Bereiche werden
/// ausgeschlossen.
pub fn ordered_manuscript_scenes(nodes: &[BinderNode]) -> Vec<&BinderNode> {
    fn traverse<'a>(
        nodes: &'a [BinderNode],
        parent_id: Option<&str>,
        result: &mut Vec<&'a BinderNode>,
    ) {
        let mut children: Vec<&BinderNode> = nodes
            .iter()
            .filter(|node| node.parent_id.as_deref() == parent_id)
            .collect();
        children.sort_by(|a, b| a.order.cmp(&b.order).then_with(|| a.title.cmp(&b.title)));

        for child in children {
            if is_node_in_trash(nodes, child) {
                continue;
            }
            if child.node_type == NodeType::Text
                && section_for_node(nodes, child) == AtlasSection::Manuscript
            {
                result.push(child);
            }
            traverse(nodes, Some(&child.id), result);
        }
    }

    let mut scenes = Vec::new();
    traverse(nodes, None, &mut scenes);
    scenes
}

/// Eine Szene als Teil des zentralen Atlas-Szenenindex.
///
/// Die Szene speichert ausschließlich Referenzen auf Atlas-IDs. Namen werden
/// zur Anzeige aus dem aktuellen Codex-Bestand aufgelöst und sind daher nicht
/// Teil dieses persistierten Modells.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct AtlasScene {
    pub id: String,
    pub title: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub parent_id: Option<String>,
    pub order: i64,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub chapter_title: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub pov_character_id: Option<String>,
    /// Alte, rein textliche POV-Angabe. Wird nur zur Erkennung veralteter
    /// Namen gelesen und nie als bestätigte Zuordnung verwendet.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub pov_name: Option<String>,
    #[serde(default)]
    pub character_ids: Vec<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub setting_location_id: Option<String>,
    /// Alte, rein textliche Schauplatzangabe (nur Diagnose).
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub setting_name: Option<String>,
    #[serde(default)]
    pub location_ids: Vec<String>,
    #[serde(default)]
    pub event_ids: Vec<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub story_date: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub story_time: Option<String>,
    #[serde(default)]
    pub time: StoryTime,
    #[serde(default)]
    pub synopsis: String,
    #[serde(default)]
    pub notes: String,
    #[serde(default)]
    pub word_count: usize,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub previous_scene_id: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub next_scene_id: Option<String>,
}

impl AtlasScene {
    fn from_node(
        nodes: &[BinderNode],
        node: &BinderNode,
        meta: &DocumentMeta,
        word_count: usize,
    ) -> Self {
        let chapter_title = node
            .parent_id
            .as_deref()
            .and_then(|parent_id| nodes.iter().find(|n| n.id == parent_id))
            .map(|parent| parent.title.clone())
            .filter(|title| !title.trim().is_empty());

        Self {
            id: node.id.clone(),
            title: node.title.clone(),
            parent_id: node.parent_id.clone(),
            order: node.order,
            chapter_title,
            pov_character_id: meta.pov_character_id.clone(),
            pov_name: meta.pov.clone().filter(|value| !value.trim().is_empty()),
            character_ids: meta.character_ids.clone().unwrap_or_default(),
            setting_location_id: meta.setting_location_id.clone(),
            setting_name: meta
                .setting
                .clone()
                .filter(|value| !value.trim().is_empty()),
            location_ids: meta.location_ids.clone().unwrap_or_default(),
            event_ids: meta.event_ids.clone().unwrap_or_default(),
            story_date: meta.story_date.clone(),
            story_time: meta.story_time.clone(),
            time: StoryTime::from_scene(meta.story_date.as_deref(), meta.story_time.as_deref()),
            synopsis: meta.synopsis.clone(),
            notes: meta.notes.clone(),
            word_count,
            previous_scene_id: None,
            next_scene_id: None,
        }
    }

    pub fn all_character_ids(&self) -> Vec<String> {
        let mut ids = self.character_ids.clone();
        if let Some(pov) = &self.pov_character_id {
            ids.push(pov.clone());
        }
        ids.sort();
        ids.dedup();
        ids
    }

    pub fn all_location_ids(&self) -> Vec<String> {
        let mut ids = self.location_ids.clone();
        if let Some(setting) = &self.setting_location_id {
            ids.push(setting.clone());
        }
        ids.sort();
        ids.dedup();
        ids
    }
}

/// Baut den Szenenindex aus Binder und Dokumentmetadaten.
pub fn build_scene_index(project_dir: &Path) -> CoreResult<Vec<AtlasScene>> {
    let (_, binder) = ProjectIo::open_project(project_dir)?;
    let nodes = &binder.nodes;

    let ordered = ordered_manuscript_scenes(nodes);
    let mut scenes: Vec<AtlasScene> = Vec::with_capacity(ordered.len());

    for node in ordered {
        let meta = ProjectIo::load_document_meta(project_dir, &node.id)?
            .unwrap_or_else(|| DocumentMeta::new(node.id.clone()));

        let word_count = ProjectIo::load_miramark(project_dir, &node.id)
            .map(|document| document.body.split_whitespace().count())
            .unwrap_or(0);

        scenes.push(AtlasScene::from_node(nodes, node, &meta, word_count));
    }

    for index in 0..scenes.len() {
        if index > 0 {
            scenes[index].previous_scene_id = Some(scenes[index - 1].id.clone());
        }
        if index + 1 < scenes.len() {
            scenes[index].next_scene_id = Some(scenes[index + 1].id.clone());
        }
    }

    Ok(scenes)
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct CharacterAppearances {
    pub character: AtlasCharacter,
    pub scene_ids: Vec<String>,
    pub pov_scene_ids: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct LocationAppearances {
    pub location: AtlasLocation,
    pub scene_ids: Vec<String>,
    pub character_ids: Vec<String>,
}

pub fn character_appearances(
    character: AtlasCharacter,
    scenes: &[AtlasScene],
) -> CharacterAppearances {
    let scene_ids: Vec<String> = scenes
        .iter()
        .filter(|scene| scene.all_character_ids().contains(&character.id))
        .map(|scene| scene.id.clone())
        .collect();

    let pov_scene_ids: Vec<String> = scenes
        .iter()
        .filter(|scene| scene.pov_character_id.as_deref() == Some(character.id.as_str()))
        .map(|scene| scene.id.clone())
        .collect();

    CharacterAppearances {
        character,
        scene_ids,
        pov_scene_ids,
    }
}

pub fn location_appearances(location: AtlasLocation, scenes: &[AtlasScene]) -> LocationAppearances {
    let scene_ids: Vec<String> = scenes
        .iter()
        .filter(|scene| scene.all_location_ids().contains(&location.id))
        .map(|scene| scene.id.clone())
        .collect();

    let mut character_ids: Vec<String> = scenes
        .iter()
        .filter(|scene| scene.all_location_ids().contains(&location.id))
        .flat_map(|scene| scene.all_character_ids())
        .collect();
    character_ids.sort();
    character_ids.dedup();

    LocationAppearances {
        location,
        scene_ids,
        character_ids,
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::core::models::document::DocumentMeta;
    use crate::core::models::{BinderNode, NodeType};

    fn scene(id: &str, parent: Option<&str>, order: i64, title: &str) -> BinderNode {
        BinderNode {
            id: id.to_string(),
            parent_id: parent.map(str::to_string),
            order,
            node_type: NodeType::Text,
            title: title.to_string(),
            icon: None,
            label_id: None,
            status_id: None,
            include_in_compile: true,
            section_type: None,
        }
    }

    fn folder(id: &str, parent: Option<&str>, order: i64, title: &str) -> BinderNode {
        BinderNode {
            id: id.to_string(),
            parent_id: parent.map(str::to_string),
            order,
            node_type: NodeType::Folder,
            title: title.to_string(),
            icon: None,
            label_id: None,
            status_id: None,
            include_in_compile: true,
            section_type: None,
        }
    }

    #[test]
    fn scene_order_follows_binder_hierarchy() {
        let nodes = vec![
            folder("ms", None, 1, "Manuskript"),
            folder("c1", Some("ms"), 2, "Kapitel 1"),
            scene("s2", Some("c1"), 200, "Szene 2"),
            scene("s1", Some("c1"), 100, "Szene 1"),
            folder("chars", None, 2, "Figuren & Charaktere"),
            scene("char1", Some("chars"), 1, "Anna"),
        ];
        let ordered = ordered_manuscript_scenes(&nodes);
        let ids: Vec<&str> = ordered.iter().map(|node| node.id.as_str()).collect();
        assert_eq!(ids, vec!["s1", "s2"]);
    }

    #[test]
    fn scene_index_links_previous_and_next() {
        let nodes = vec![
            folder("ms", None, 1, "Manuskript"),
            scene("s1", Some("ms"), 1, "Szene 1"),
            scene("s2", Some("ms"), 2, "Szene 2"),
        ];
        let meta = DocumentMeta::new("s1");
        let scene1 = AtlasScene::from_node(&nodes, &nodes[1], &meta, 10);
        let scene2 = AtlasScene::from_node(&nodes, &nodes[2], &meta, 5);
        assert_eq!(scene1.time, StoryTime::unknown());
        assert_eq!(scene2.word_count, 5);
    }

    #[test]
    fn character_appearances_include_pov() {
        let mut scene = AtlasScene {
            id: "s1".into(),
            title: "Szene".into(),
            parent_id: None,
            order: 1,
            chapter_title: None,
            pov_character_id: Some("anna".into()),
            pov_name: Some("Anna".into()),
            character_ids: vec!["ben".into()],
            setting_location_id: None,
            setting_name: None,
            location_ids: vec![],
            event_ids: vec![],
            story_date: None,
            story_time: None,
            time: StoryTime::unknown(),
            synopsis: String::new(),
            notes: String::new(),
            word_count: 0,
            previous_scene_id: None,
            next_scene_id: None,
        };
        let character = AtlasCharacter {
            id: "anna".into(),
            name: "Anna".into(),
            aliases: vec![],
            role: None,
            description: None,
            image: None,
            tags: vec![],
            fields: Default::default(),
            scene_ids: vec![],
            pov_scene_ids: vec![],
            relationship_ids: vec![],
        };
        let appearances = character_appearances(character, &[scene.clone()]);
        assert_eq!(appearances.scene_ids, vec!["s1"]);
        assert_eq!(appearances.pov_scene_ids, vec!["s1"]);

        scene.character_ids.clear();
        assert_eq!(scene.all_character_ids(), vec!["anna"]);
    }
}
