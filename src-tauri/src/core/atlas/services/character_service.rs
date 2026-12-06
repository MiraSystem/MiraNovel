use crate::core::atlas::models::AtlasCharacter;
use crate::core::atlas::services::scene_service::AtlasScene;
use crate::core::models::CodexEntry;
use std::collections::HashMap;

/// Baut die zentrale Figurensicht ausschließlich aus Codex-Einträgen.
pub fn characters_from_entries(entries: &[CodexEntry]) -> Vec<AtlasCharacter> {
    let mut characters: Vec<AtlasCharacter> = entries
        .iter()
        .filter(|entry| entry.category().is_character())
        .map(AtlasCharacter::from_entry)
        .collect();
    characters.sort_by_key(|a| a.name.to_lowercase());
    characters
}

/// Ergänzt Szenen- und Beziehungsreferenzen, ohne sie zu duplizieren.
pub fn attach_references(
    characters: &mut [AtlasCharacter],
    scenes: &[AtlasScene],
    relationship_ids_by_character: &HashMap<String, Vec<String>>,
) {
    for character in characters.iter_mut() {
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

        character.scene_ids = scene_ids;
        character.pov_scene_ids = pov_scene_ids;
        character.relationship_ids = relationship_ids_by_character
            .get(&character.id)
            .cloned()
            .unwrap_or_default();
    }
}

pub fn find_character(characters: &[AtlasCharacter], id: &str) -> Option<AtlasCharacter> {
    characters
        .iter()
        .find(|character| character.id == id)
        .cloned()
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::core::models::{CodexCategory, CodexEntry};

    #[test]
    fn only_character_categories_are_returned() {
        let entries = vec![
            CodexEntry::new("Anna", CodexCategory::Character),
            CodexEntry::new("Berlin", CodexCategory::Location),
        ];
        let characters = characters_from_entries(&entries);
        assert_eq!(characters.len(), 1);
        assert_eq!(characters[0].name, "Anna");
    }
}
