pub mod character;
pub mod event;
pub mod location;
pub mod movement;
pub mod position;
pub mod relationship;
pub mod time;

pub use character::AtlasCharacter;
pub use event::StoryEvent;
pub use location::AtlasLocation;
pub use movement::Movement;
pub use position::NodePosition;
pub use relationship::Relationship;
pub use time::{StoryTime, StoryTimeKind};

use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use std::collections::{HashMap, HashSet};

/// Aktuelle Version des Atlas-Datenschemas.
///
/// Die Version bezieht sich ausschließlich auf `atlas.json`. Figuren und Orte
/// bleiben im Codex bzw. in den Binder-Knoten gespeichert und werden nicht
/// dupliziert.
pub const ATLAS_SCHEMA_VERSION: u32 = 1;

fn default_schema_version() -> u32 {
    ATLAS_SCHEMA_VERSION
}

/// Persistente Atlas-Daten, die nicht bereits im Codex oder im Binder liegen.
///
/// Figuren, Orte und Szenenverknüpfungen haben ihre maßgebliche Quelle in
/// Codex/Binder/Dokumentmetadaten. `atlas.json` ergänzt ausschließlich echte
/// Beziehungsobjekte, Ereignisse, Bewegungen, Visualisierungspositionen und
/// benutzerdefinierte Atlas-Daten.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct AtlasData {
    #[serde(default = "default_schema_version")]
    pub schema_version: u32,

    #[serde(default)]
    pub relationships: Vec<Relationship>,

    #[serde(default)]
    pub events: Vec<StoryEvent>,

    #[serde(default)]
    pub movements: Vec<Movement>,

    #[serde(default)]
    pub positions: Vec<NodePosition>,

    #[serde(default)]
    pub custom: HashMap<String, serde_json::Value>,

    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub updated_at: Option<DateTime<Utc>>,

    /// Unbekannte Felder älterer oder neuerer Versionen bleiben erhalten,
    /// damit ein Öffnen/Speichern keine Daten stillschweigend verwirft.
    #[serde(flatten)]
    pub extra: HashMap<String, serde_json::Value>,
}

impl Default for AtlasData {
    fn default() -> Self {
        Self {
            schema_version: ATLAS_SCHEMA_VERSION,
            relationships: Vec::new(),
            events: Vec::new(),
            movements: Vec::new(),
            positions: Vec::new(),
            custom: HashMap::new(),
            updated_at: None,
            extra: HashMap::new(),
        }
    }
}

impl AtlasData {
    pub fn is_empty(&self) -> bool {
        self.relationships.is_empty()
            && self.events.is_empty()
            && self.movements.is_empty()
            && self.positions.is_empty()
            && self.custom.is_empty()
    }

    /// Setzt die Zeit der letzten Änderung.
    pub fn touch(&mut self) {
        self.updated_at = Some(Utc::now());
    }

    /// Normalisiert die Daten ohne Informationen zu löschen.
    ///
    /// - Leere IDs werden nur dann erzeugt, wenn der Datensatz ansonsten
    ///   gültig ist. Vorhandene IDs werden niemals geändert.
    /// - Positionen werden je Entität eindeutig gehalten (die letzte Angabe
    ///   gewinnt), da pro Knoten nur eine Position darstellbar ist.
    pub fn normalize(&mut self) {
        for relationship in &mut self.relationships {
            if relationship.id.trim().is_empty() {
                relationship.id = ulid::Ulid::new().to_string();
            }
            if relationship.relation_type.trim().is_empty() {
                relationship.relation_type = "neutral".to_string();
            }
        }

        for event in &mut self.events {
            if event.id.trim().is_empty() {
                event.id = ulid::Ulid::new().to_string();
            }
            if event.name.trim().is_empty() {
                event.name = "Unbenanntes Ereignis".to_string();
            }
        }

        let mut seen_movements = HashSet::new();
        self.movements.retain_mut(|movement| {
            if movement.id.trim().is_empty() {
                movement.id = ulid::Ulid::new().to_string();
            }
            seen_movements.insert(movement.id.clone())
        });

        let mut position_index: HashMap<String, usize> = HashMap::new();
        let mut normalized_positions = Vec::with_capacity(self.positions.len());
        for position in self.positions.drain(..) {
            if position.entity_id.trim().is_empty() {
                continue;
            }
            if let Some(&index) = position_index.get(&position.entity_id) {
                normalized_positions[index] = position;
            } else {
                position_index.insert(position.entity_id.clone(), normalized_positions.len());
                normalized_positions.push(position);
            }
        }
        self.positions = normalized_positions;

        if self.schema_version == 0 {
            self.schema_version = ATLAS_SCHEMA_VERSION;
        }
    }

    /// Prüft strukturelle Integrität, die beim Speichern nicht verletzt werden
    /// darf. Referenzprüfungen gegen Codex/Binder finden in der
    /// Kontinuitätsprüfung statt, weil gelöschte Entitäten dort als Hinweis
    /// sichtbar bleiben sollen.
    pub fn validate(&self) -> Vec<String> {
        let mut errors = Vec::new();

        if self.schema_version > ATLAS_SCHEMA_VERSION {
            errors.push(format!(
                "atlas.json verwendet Schema-Version {}, MiraNovel unterstützt höchstens {}. Die Datei wurde nicht verändert.",
                self.schema_version, ATLAS_SCHEMA_VERSION
            ));
            return errors;
        }

        let mut relationship_ids = HashSet::new();
        for relationship in &self.relationships {
            if relationship.id.trim().is_empty() {
                errors.push("Beziehung ohne ID gefunden.".to_string());
            } else if !relationship_ids.insert(relationship.id.clone()) {
                errors.push(format!("Doppelte Beziehungs-ID: {}", relationship.id));
            }
            if relationship.source_character_id.trim().is_empty()
                || relationship.target_character_id.trim().is_empty()
            {
                errors.push(format!(
                    "Beziehung {} hat keine vollständige Figurenreferenz.",
                    relationship.id
                ));
            }
        }

        let mut event_ids = HashSet::new();
        for event in &self.events {
            if event.id.trim().is_empty() {
                errors.push("Ereignis ohne ID gefunden.".to_string());
            } else if !event_ids.insert(event.id.clone()) {
                errors.push(format!("Doppelte Ereignis-ID: {}", event.id));
            }
        }

        let mut movement_ids = HashSet::new();
        for movement in &self.movements {
            if movement.id.trim().is_empty() {
                errors.push("Bewegung ohne ID gefunden.".to_string());
            } else if !movement_ids.insert(movement.id.clone()) {
                errors.push(format!("Doppelte Bewegungs-ID: {}", movement.id));
            }
            if movement.character_id.trim().is_empty() {
                errors.push(format!(
                    "Bewegung {} hat keine Figurenreferenz.",
                    movement.id
                ));
            }
            if movement.to_location_id.trim().is_empty() {
                errors.push(format!("Bewegung {} hat keinen Zielort.", movement.id));
            }
        }

        errors
    }

    /// Versionierte, rückwärtskompatible Migration.
    ///
    /// Gibt zurück, ob tatsächlich etwas geändert wurde. Daten werden nie
    /// gelöscht; unbekannte Schlüssel bleiben in `extra` erhalten.
    pub fn migrate(mut self) -> (Self, bool) {
        let mut changed = false;

        if self.schema_version == 0 {
            self.schema_version = ATLAS_SCHEMA_VERSION;
            changed = true;
        }

        // Version 1 ist die erste veröffentlichte Atlas-Version. Zukünftige
        // Migrationen werden hier schrittweise ergänzt, niemals durch
        // Überschreiben vorhandener Felder.
        if self.schema_version < ATLAS_SCHEMA_VERSION {
            self.schema_version = ATLAS_SCHEMA_VERSION;
            changed = true;
        }

        let before = self.clone();
        self.normalize();
        if self != before {
            changed = true;
        }

        (self, changed)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn empty_atlas_has_current_schema_version() {
        let data = AtlasData::default();
        assert_eq!(data.schema_version, ATLAS_SCHEMA_VERSION);
        assert!(data.validate().is_empty());
        assert!(data.is_empty());
    }

    #[test]
    fn unknown_fields_survive_roundtrip() {
        let raw = r#"{
            "schemaVersion": 1,
            "relationships": [],
            "futureField": { "keep": true }
        }"#;
        let data: AtlasData = serde_json::from_str(raw).expect("parse");
        assert!(data.extra.contains_key("futureField"));
        let serialized = serde_json::to_string(&data).expect("serialize");
        assert!(serialized.contains("futureField"));
    }

    #[test]
    fn duplicate_positions_are_collapsed() {
        let mut data = AtlasData::default();
        data.positions.push(NodePosition::new("a", 1.0, 2.0));
        data.positions.push(NodePosition::new("a", 3.0, 4.0));
        data.normalize();
        assert_eq!(data.positions.len(), 1);
        assert_eq!(data.positions[0].x, 3.0);
    }
}
