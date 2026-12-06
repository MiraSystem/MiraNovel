use super::time::StoryTime;
use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use ulid::Ulid;

/// Ein erzählerisches Ereignis mit optionaler Zeit- und Ortsbindung.
///
/// Ereignisse können von Szenen referenziert werden (`DocumentMeta.eventIds`).
/// Sie enthalten niemals Kopien von Figuren- oder Ortsdatensätzen.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct StoryEvent {
    pub id: String,
    pub name: String,

    #[serde(default)]
    pub description: String,

    #[serde(default)]
    pub time: StoryTime,

    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub location_id: Option<String>,

    #[serde(default)]
    pub character_ids: Vec<String>,

    #[serde(default)]
    pub scene_ids: Vec<String>,

    /// Ausdrücklich definierte Vorgänger. Die Kontinuitätsprüfung erkennt
    /// fehlende Referenzen, Zyklen und Ereignisse vor ihrem Vorgänger.
    #[serde(default)]
    pub previous_event_ids: Vec<String>,

    #[serde(default)]
    pub tags: Vec<String>,

    #[serde(default)]
    pub custom: HashMap<String, serde_json::Value>,
}

impl StoryEvent {
    pub fn new(name: impl Into<String>) -> Self {
        Self {
            id: Ulid::new().to_string(),
            name: name.into(),
            description: String::new(),
            time: StoryTime::unknown(),
            location_id: None,
            character_ids: Vec::new(),
            scene_ids: Vec::new(),
            previous_event_ids: Vec::new(),
            tags: Vec::new(),
            custom: HashMap::new(),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn new_event_has_no_invented_time() {
        let event = StoryEvent::new("Der Aufbruch");
        assert!(event.time.is_unknown());
        assert!(event.time.absolute_minutes().is_none());
    }
}
