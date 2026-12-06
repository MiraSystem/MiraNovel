use crate::core::atlas::models::{Movement, StoryEvent, StoryTime};
use crate::core::atlas::services::scene_service::AtlasScene;
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum TimelineKind {
    Scene,
    Event,
    Movement,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct TimelineEntry {
    pub kind: TimelineKind,
    pub id: String,
    pub title: String,
    #[serde(default)]
    pub description: String,
    #[serde(default)]
    pub time: StoryTime,
    /// Nur gesetzt, wenn die Zeit vollständig auflösbar ist. Unbekannte Zeiten
    /// werden nicht geschätzt und stehen am Ende der Liste.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub sort_minutes: Option<i64>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub scene_id: Option<String>,
    #[serde(default)]
    pub character_ids: Vec<String>,
    #[serde(default)]
    pub location_ids: Vec<String>,
    #[serde(default)]
    pub event_ids: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct AtlasTimeline {
    pub entries: Vec<TimelineEntry>,
    pub scenes: Vec<AtlasScene>,
    pub events: Vec<StoryEvent>,
    pub movements: Vec<Movement>,
}

pub fn build_timeline(
    scenes: Vec<AtlasScene>,
    events: Vec<StoryEvent>,
    movements: Vec<Movement>,
) -> AtlasTimeline {
    let mut entries: Vec<TimelineEntry> = Vec::new();

    for scene in &scenes {
        entries.push(TimelineEntry {
            kind: TimelineKind::Scene,
            id: scene.id.clone(),
            title: scene.title.clone(),
            description: scene.synopsis.clone(),
            time: scene.time.clone(),
            sort_minutes: scene.time.absolute_minutes(),
            scene_id: Some(scene.id.clone()),
            character_ids: scene.all_character_ids(),
            location_ids: scene.all_location_ids(),
            event_ids: scene.event_ids.clone(),
        });
    }

    for event in &events {
        entries.push(TimelineEntry {
            kind: TimelineKind::Event,
            id: event.id.clone(),
            title: event.name.clone(),
            description: event.description.clone(),
            time: event.time.clone(),
            sort_minutes: event.time.absolute_minutes(),
            scene_id: event.scene_ids.first().cloned(),
            character_ids: event.character_ids.clone(),
            location_ids: event.location_id.iter().cloned().collect(),
            event_ids: vec![event.id.clone()],
        });
    }

    for movement in &movements {
        let mut location_ids = vec![movement.to_location_id.clone()];
        if let Some(from) = &movement.from_location_id {
            location_ids.push(from.clone());
        }
        entries.push(TimelineEntry {
            kind: TimelineKind::Movement,
            id: movement.id.clone(),
            title: movement
                .transport
                .clone()
                .filter(|transport| !transport.trim().is_empty())
                .unwrap_or_else(|| "Ortswechsel".to_string()),
            description: movement.notes.clone(),
            time: movement
                .arrival_time
                .clone()
                .unwrap_or_else(|| movement.start_time.clone()),
            sort_minutes: movement
                .arrival_time
                .as_ref()
                .and_then(StoryTime::absolute_minutes)
                .or_else(|| movement.start_time.absolute_minutes()),
            scene_id: movement.scene_id.clone(),
            character_ids: vec![movement.character_id.clone()],
            location_ids,
            event_ids: Vec::new(),
        });
    }

    entries.sort_by(|a, b| match (a.sort_minutes, b.sort_minutes) {
        (Some(a_time), Some(b_time)) => a_time.cmp(&b_time).then_with(|| a.id.cmp(&b.id)),
        (Some(_), None) => std::cmp::Ordering::Less,
        (None, Some(_)) => std::cmp::Ordering::Greater,
        (None, None) => a.id.cmp(&b.id),
    });

    AtlasTimeline {
        entries,
        scenes,
        events,
        movements,
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::core::atlas::models::Movement;

    fn scene(id: &str, story_date: Option<&str>, story_time: Option<&str>) -> AtlasScene {
        AtlasScene {
            id: id.into(),
            title: id.into(),
            parent_id: None,
            order: 1,
            chapter_title: None,
            pov_character_id: None,
            pov_name: None,
            character_ids: vec![],
            setting_location_id: None,
            setting_name: None,
            location_ids: vec![],
            event_ids: vec![],
            story_date: story_date.map(str::to_string),
            story_time: story_time.map(str::to_string),
            time: StoryTime::from_scene(story_date, story_time),
            synopsis: String::new(),
            notes: String::new(),
            word_count: 0,
            previous_scene_id: None,
            next_scene_id: None,
        }
    }

    #[test]
    fn known_times_sort_before_unknown_times() {
        let scenes = vec![
            scene("late", Some("2026-05-12"), Some("14:00")),
            scene("unknown", None, None),
            scene("early", Some("2026-05-12"), Some("09:00")),
        ];
        let timeline = build_timeline(scenes, vec![], vec![]);
        let ids: Vec<&str> = timeline
            .entries
            .iter()
            .map(|entry| entry.id.as_str())
            .collect();
        assert_eq!(ids, vec!["early", "late", "unknown"]);
    }

    #[test]
    fn movements_use_arrival_time() {
        let mut movement = Movement::new("anna", "berlin");
        movement.start_time = StoryTime::from_scene(Some("2026-05-12"), Some("09:00"));
        movement.arrival_time = Some(StoryTime::from_scene(Some("2026-05-12"), Some("11:00")));
        let timeline = build_timeline(vec![], vec![], vec![movement]);
        assert_eq!(timeline.entries[0].title, "Ortswechsel");
        assert!(timeline.entries[0].sort_minutes.is_some());
    }
}
