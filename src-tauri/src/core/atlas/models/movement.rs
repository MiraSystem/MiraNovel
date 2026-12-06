use super::time::StoryTime;
use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use ulid::Ulid;

/// Eine Figurenbewegung zwischen zwei Orten.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct Movement {
    pub id: String,

    pub character_id: String,

    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub from_location_id: Option<String>,

    pub to_location_id: String,

    #[serde(default)]
    pub start_time: StoryTime,

    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub arrival_time: Option<StoryTime>,

    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub transport: Option<String>,

    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub scene_id: Option<String>,

    #[serde(default)]
    pub notes: String,

    #[serde(default)]
    pub custom: HashMap<String, serde_json::Value>,
}

impl Movement {
    pub fn new(character_id: impl Into<String>, to_location_id: impl Into<String>) -> Self {
        Self {
            id: Ulid::new().to_string(),
            character_id: character_id.into(),
            from_location_id: None,
            to_location_id: to_location_id.into(),
            start_time: StoryTime::unknown(),
            arrival_time: None,
            transport: None,
            scene_id: None,
            notes: String::new(),
            custom: HashMap::new(),
        }
    }

    /// Liefert Start- und Ankunftszeit, sofern beide vollständig auflösbar sind.
    pub fn duration_minutes(&self) -> Option<i64> {
        let start = self.start_time.absolute_minutes()?;
        let arrival = self.arrival_time.as_ref()?.absolute_minutes()?;
        Some(arrival - start)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn missing_times_produce_no_duration() {
        let movement = Movement::new("c1", "loc1");
        assert!(movement.duration_minutes().is_none());
    }
}
