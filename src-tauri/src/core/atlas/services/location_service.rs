use crate::core::atlas::models::AtlasLocation;
use crate::core::atlas::services::scene_service::AtlasScene;
use crate::core::models::CodexEntry;
use std::collections::{HashMap, HashSet};

/// Baut die zentrale Ortssicht ausschließlich aus Codex-Einträgen.
pub fn locations_from_entries(entries: &[CodexEntry]) -> Vec<AtlasLocation> {
    let mut locations: Vec<AtlasLocation> = entries
        .iter()
        .filter(|entry| entry.category().is_location())
        .map(AtlasLocation::from_entry)
        .collect();
    locations.sort_by_key(|a| a.name.to_lowercase());
    locations
}

/// Füllt Kind- und Szenenreferenzen aus den vorhandenen IDs.
///
/// Es werden keine neuen Orte erzeugt; unbekannte Eltern bleiben als
/// Referenz erhalten und werden von der Kontinuitätsprüfung gemeldet.
pub fn attach_references(locations: &mut [AtlasLocation], scenes: &[AtlasScene]) {
    let mut child_map: HashMap<String, Vec<String>> = HashMap::new();
    for location in locations.iter() {
        if let Some(parent_id) = &location.parent_location_id {
            child_map
                .entry(parent_id.clone())
                .or_default()
                .push(location.id.clone());
        }
    }

    for location in locations.iter_mut() {
        if let Some(children) = child_map.get(&location.id) {
            let mut children = children.clone();
            children.sort();
            location.child_location_ids = children;
        }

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

        location.scene_ids = scene_ids;
        location.character_ids = character_ids;
    }
}

/// Liefert alle Orte inklusive Unterorten (für Filter und Anzeige).
pub fn descendant_ids(locations: &[AtlasLocation], root_id: &str) -> Vec<String> {
    let mut result = Vec::new();
    let mut stack = vec![root_id.to_string()];
    let mut visited = HashSet::new();

    while let Some(current) = stack.pop() {
        for location in locations
            .iter()
            .filter(|location| location.parent_location_id.as_deref() == Some(current.as_str()))
        {
            if visited.insert(location.id.clone()) {
                result.push(location.id.clone());
                stack.push(location.id.clone());
            }
        }
    }

    result
}

pub fn find_location(locations: &[AtlasLocation], id: &str) -> Option<AtlasLocation> {
    locations.iter().find(|location| location.id == id).cloned()
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::core::models::{CodexCategory, CodexEntry};

    fn entry(name: &str, parent: Option<&str>) -> CodexEntry {
        let mut entry = CodexEntry::new(name, CodexCategory::Location);
        if let Some(parent) = parent {
            entry
                .frontmatter
                .fields
                .insert("parentLocationId".to_string(), parent.to_string());
        }
        entry
    }

    #[test]
    fn hierarchy_is_derived_from_explicit_parent_field() {
        let mut world = entry("Welt", None);
        world.frontmatter.id = "world".into();
        let mut city = entry("Stadt", Some("world"));
        city.frontmatter.id = "city".into();
        let mut locations = locations_from_entries(&[world, city]);
        attach_references(&mut locations, &[]);
        let world = locations.iter().find(|l| l.id == "world").unwrap();
        assert_eq!(world.child_location_ids, vec!["city"]);
        assert_eq!(descendant_ids(&locations, "world"), vec!["city"]);
    }
}
