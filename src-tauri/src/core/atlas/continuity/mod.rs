pub mod character_rules;
pub mod location_rules;
pub mod relationship_rules;
pub mod time_rules;

#[cfg(test)]
mod tests;

use crate::core::atlas::models::{
    AtlasCharacter, AtlasLocation, Movement, Relationship, StoryEvent,
};
use crate::core::atlas::services::scene_service::AtlasScene;
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum ContinuitySeverity {
    Info,
    Warning,
    Error,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum ContinuityCategory {
    Characters,
    Locations,
    Time,
    Relationships,
    Scenes,
}

/// Ein einzelner, nachvollziehbarer Kontinuitätshinweis.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct ContinuityIssue {
    /// Eindeutige Instanz-ID für die UI.
    pub id: String,
    /// Stabile Regel-ID, z. B. `character.missing_reference`.
    pub rule_id: String,
    pub category: ContinuityCategory,
    pub severity: ContinuitySeverity,
    pub title: String,
    pub description: String,
    /// Nachvollziehbare Begründung auf Basis der gespeicherten Daten.
    pub explanation: String,
    pub entity_ids: Vec<String>,
    pub scene_ids: Vec<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub suggestion: Option<String>,
}

impl ContinuityIssue {
    #[allow(clippy::too_many_arguments)]
    pub fn new(
        rule_id: &str,
        category: ContinuityCategory,
        severity: ContinuitySeverity,
        title: impl Into<String>,
        description: impl Into<String>,
        explanation: impl Into<String>,
        entity_ids: Vec<String>,
        scene_ids: Vec<String>,
    ) -> Self {
        let key = entity_ids
            .iter()
            .chain(scene_ids.iter())
            .cloned()
            .collect::<Vec<_>>()
            .join("_");
        let id = if key.is_empty() {
            rule_id.to_string()
        } else {
            format!("{rule_id}:{key}")
        };

        Self {
            id,
            rule_id: rule_id.to_string(),
            category,
            severity,
            title: title.into(),
            description: description.into(),
            explanation: explanation.into(),
            entity_ids,
            scene_ids,
            suggestion: None,
        }
    }

    pub fn with_suggestion(mut self, suggestion: impl Into<String>) -> Self {
        self.suggestion = Some(suggestion.into());
        self
    }
}

/// Alle Daten, gegen die die deterministische Prüfengine läuft.
pub struct ContinuityContext<'a> {
    pub characters: &'a [AtlasCharacter],
    pub locations: &'a [AtlasLocation],
    pub scenes: &'a [AtlasScene],
    pub relationships: &'a [Relationship],
    pub events: &'a [StoryEvent],
    pub movements: &'a [Movement],
}

impl<'a> ContinuityContext<'a> {
    pub fn character_exists(&self, id: &str) -> bool {
        self.characters.iter().any(|character| character.id == id)
    }

    pub fn location_exists(&self, id: &str) -> bool {
        self.locations.iter().any(|location| location.id == id)
    }

    pub fn scene_exists(&self, id: &str) -> bool {
        self.scenes.iter().any(|scene| scene.id == id)
    }

    pub fn event_exists(&self, id: &str) -> bool {
        self.events.iter().any(|event| event.id == id)
    }
}

fn severity_rank(severity: ContinuitySeverity) -> u8 {
    match severity {
        ContinuitySeverity::Error => 0,
        ContinuitySeverity::Warning => 1,
        ContinuitySeverity::Info => 2,
    }
}

/// Führt alle Regeln aus. Die Reihenfolge ist deterministisch.
pub fn run(
    characters: &[AtlasCharacter],
    locations: &[AtlasLocation],
    scenes: &[AtlasScene],
    relationships: &[Relationship],
    events: &[StoryEvent],
    movements: &[Movement],
) -> Vec<ContinuityIssue> {
    let context = ContinuityContext {
        characters,
        locations,
        scenes,
        relationships,
        events,
        movements,
    };

    let mut issues = Vec::new();
    issues.extend(character_rules::check(&context));
    issues.extend(location_rules::check(&context));
    issues.extend(time_rules::check(&context));
    issues.extend(relationship_rules::check(&context));

    issues.sort_by(|a, b| {
        severity_rank(a.severity)
            .cmp(&severity_rank(b.severity))
            .then_with(|| a.rule_id.cmp(&b.rule_id))
            .then_with(|| a.id.cmp(&b.id))
    });
    issues.dedup_by(|a, b| a.id == b.id);
    issues
}
