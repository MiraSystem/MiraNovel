use super::time::StoryTime;
use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use ulid::Ulid;

fn default_relation_type() -> String {
    "neutral".to_string()
}

/// Eine echte, zentrale Beziehung zwischen zwei Figuren.
///
/// Beziehungen sind eigenständige Datenobjekte und werden ausschließlich im
/// Atlas gespeichert. Figurenprofile enthalten nur noch abgeleitete oder
/// migrierte Altbeziehungen.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct Relationship {
    pub id: String,

    pub source_character_id: String,
    pub target_character_id: String,

    #[serde(default = "default_relation_type")]
    pub relation_type: String,

    #[serde(default)]
    pub description: String,

    /// Gerichtete Beziehung: „A ist Bs Bruder“ ist nicht „B ist As Bruder“.
    #[serde(default)]
    pub directed: bool,

    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub start_time: Option<StoryTime>,

    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub end_time: Option<StoryTime>,

    #[serde(default)]
    pub scene_ids: Vec<String>,

    /// Optionale Intensität, z. B. -5 (Feindschaft) bis +5 (tiefe Bindung).
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub intensity: Option<f64>,

    /// Optionale, vom Autor definierte Farbe (Hex). Ohne Angabe wird die
    /// Standardfarbe des Beziehungstyps verwendet.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub color: Option<String>,

    #[serde(default)]
    pub custom: HashMap<String, serde_json::Value>,
}

impl Relationship {
    pub fn new(
        source_character_id: impl Into<String>,
        target_character_id: impl Into<String>,
        relation_type: impl Into<String>,
    ) -> Self {
        Self {
            id: Ulid::new().to_string(),
            source_character_id: source_character_id.into(),
            target_character_id: target_character_id.into(),
            relation_type: relation_type.into(),
            description: String::new(),
            directed: false,
            start_time: None,
            end_time: None,
            scene_ids: Vec::new(),
            intensity: None,
            color: None,
            custom: HashMap::new(),
        }
    }

    /// Normalisierter Typ für Vergleiche und Farbzuordnung.
    pub fn normalized_type(&self) -> String {
        let trimmed = self.relation_type.trim().to_lowercase();
        match trimmed.as_str() {
            "freund" | "freundschaft" => "friend".to_string(),
            "feind" | "feindschaft" => "enemy".to_string(),
            _ => trimmed,
        }
    }

    /// Stabile Schlüssel für Duplikaterkennung. Gerichtete Beziehungen werden
    /// geordnet verglichen, ungerichtete ohne Richtung.
    pub fn duplicate_key(&self) -> String {
        let source = self.source_character_id.trim();
        let target = self.target_character_id.trim();
        let (a, b) = if self.directed || source <= target {
            (source, target)
        } else {
            (target, source)
        };
        format!("{a}|{b}|{}", self.normalized_type())
    }

    /// Standardfarbe je Beziehungstyp (Hex). Wird nur im Frontend visualisiert.
    pub fn default_color(&self) -> &'static str {
        match self.normalized_type().as_str() {
            "friend" | "freund" | "freundschaft" | "ally" | "verbündet" | "verbuendet" => {
                "#22c55e"
            }
            "enemy" | "feind" | "feindschaft" | "rival" | "rivale" => "#ef4444",
            "family" | "familie" | "parent" | "kind" | "child" | "sibling" | "geschwister" => {
                "#3b82f6"
            }
            "love" | "lover" | "romantic" | "liebe" | "partner" | "spouse" | "ehe" => "#ec4899",
            _ => "#94a3b8",
        }
    }

    pub fn color_or_default(&self) -> &str {
        self.color
            .as_deref()
            .unwrap_or_else(|| self.default_color())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn undirected_relationships_share_duplicate_key() {
        let a = Relationship::new("a", "b", "friend");
        let mut b = Relationship::new("b", "a", "Friend");
        b.directed = false;
        assert_eq!(a.duplicate_key(), b.duplicate_key());
    }

    #[test]
    fn directed_relationships_are_distinct() {
        let mut a = Relationship::new("a", "b", "sibling");
        a.directed = true;
        let mut b = Relationship::new("b", "a", "sibling");
        b.directed = true;
        assert_ne!(a.duplicate_key(), b.duplicate_key());
    }

    #[test]
    fn relationship_colors_are_type_based() {
        let rel = Relationship::new("a", "b", "enemy");
        assert_eq!(rel.color_or_default(), "#ef4444");
    }
}
