use crate::core::models::CodexEntry;
use serde::{Deserialize, Serialize};
use std::collections::HashMap;

/// Zentraler Orts-Datensatz des Atlas.
///
/// Wie bei Figuren bleibt der Codex-Eintrag die maßgebliche Quelle. Die
/// Hierarchie wird aus dem explizit gespeicherten Feld `parentLocationId`
/// gelesen; es wird keine separate Ortsdatenbank angelegt.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct AtlasLocation {
    pub id: String,
    pub name: String,

    #[serde(default)]
    pub aliases: Vec<String>,

    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub location_type: Option<String>,

    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub parent_location_id: Option<String>,

    #[serde(default)]
    pub child_location_ids: Vec<String>,

    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub description: Option<String>,

    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub image: Option<String>,

    #[serde(default)]
    pub tags: Vec<String>,

    #[serde(default)]
    pub fields: HashMap<String, String>,

    #[serde(default)]
    pub scene_ids: Vec<String>,

    #[serde(default)]
    pub character_ids: Vec<String>,
}

impl AtlasLocation {
    pub fn from_entry(entry: &CodexEntry) -> Self {
        let fields = entry.frontmatter.fields.clone();
        let parent_location_id = ["parentLocationId", "parentLocation", "parentId", "parent"]
            .iter()
            .find_map(|key| fields.get(*key))
            .map(|value| value.trim().to_string())
            .filter(|value| !value.is_empty());

        Self {
            id: entry.id().to_string(),
            name: entry.name().to_string(),
            aliases: entry.aliases().to_vec(),
            location_type: fields
                .get("locationType")
                .cloned()
                .filter(|value| !value.trim().is_empty()),
            parent_location_id,
            child_location_ids: Vec::new(),
            description: {
                let body = entry.body.trim();
                (!body.is_empty()).then(|| body.to_string())
            },
            image: entry.frontmatter.image.clone(),
            tags: entry.frontmatter.tags.clone(),
            fields,
            scene_ids: Vec::new(),
            character_ids: Vec::new(),
        }
    }

    pub fn display_names(&self) -> Vec<String> {
        let mut names = vec![self.name.clone()];
        names.extend(self.aliases.iter().cloned());
        names
            .into_iter()
            .map(|value| value.trim().to_string())
            .filter(|value| !value.is_empty())
            .collect()
    }
}
