use super::*;
use crate::core::atlas::models::{
    AtlasCharacter, AtlasLocation, Movement, Relationship, StoryEvent, StoryTime,
};
use crate::core::atlas::services::scene_service::AtlasScene;

fn character(id: &str, name: &str) -> AtlasCharacter {
    AtlasCharacter {
        id: id.into(),
        name: name.into(),
        aliases: Vec::new(),
        role: None,
        description: None,
        image: None,
        tags: Vec::new(),
        fields: Default::default(),
        scene_ids: Vec::new(),
        pov_scene_ids: Vec::new(),
        relationship_ids: Vec::new(),
    }
}

fn location(id: &str, name: &str) -> AtlasLocation {
    AtlasLocation {
        id: id.into(),
        name: name.into(),
        aliases: Vec::new(),
        location_type: None,
        parent_location_id: None,
        child_location_ids: Vec::new(),
        description: None,
        image: None,
        tags: Vec::new(),
        fields: Default::default(),
        scene_ids: Vec::new(),
        character_ids: Vec::new(),
    }
}

fn scene(id: &str, setting: Option<&str>, date: Option<&str>, time: Option<&str>) -> AtlasScene {
    AtlasScene {
        id: id.into(),
        title: id.into(),
        parent_id: None,
        order: 1,
        chapter_title: None,
        pov_character_id: None,
        pov_name: None,
        character_ids: Vec::new(),
        setting_location_id: setting.map(str::to_string),
        setting_name: None,
        location_ids: Vec::new(),
        event_ids: Vec::new(),
        story_date: date.map(str::to_string),
        story_time: time.map(str::to_string),
        time: StoryTime::from_scene(date, time),
        synopsis: String::new(),
        notes: String::new(),
        word_count: 0,
        previous_scene_id: None,
        next_scene_id: None,
    }
}

fn rules(ids: &[&str]) -> Vec<String> {
    ids.iter().map(|id| (*id).to_string()).collect()
}

#[test]
fn reports_missing_character_reference() {
    let mut s = scene("s1", None, None, None);
    s.character_ids = vec!["ghost".into()];
    let issues = run(&[], &[], &[s], &[], &[], &[]);
    assert!(issues.iter().any(|issue| {
        issue.rule_id == "character.missing_reference"
            && issue.entity_ids == rules(&["ghost"])
            && issue.scene_ids == rules(&["s1"])
    }));
}

#[test]
fn missing_pov_is_info_not_error() {
    let mut s = scene("s1", None, None, None);
    s.character_ids = vec!["anna".into()];
    let issues = run(&[character("anna", "Anna")], &[], &[s], &[], &[], &[]);
    let issue = issues
        .iter()
        .find(|issue| issue.rule_id == "character.missing_pov")
        .expect("missing POV issue");
    assert_eq!(issue.severity, ContinuitySeverity::Info);
}

#[test]
fn reports_conflicting_presence_at_same_resolved_time() {
    let mut a = scene("s1", Some("berlin"), Some("2026-05-12"), Some("09:00"));
    a.character_ids = vec!["anna".into()];
    let mut b = scene("s2", Some("hamburg"), Some("2026-05-12"), Some("09:00"));
    b.character_ids = vec!["anna".into()];

    let issues = run(
        &[character("anna", "Anna")],
        &[location("berlin", "Berlin"), location("hamburg", "Hamburg")],
        &[a, b],
        &[],
        &[],
        &[],
    );

    assert!(
        issues
            .iter()
            .any(|issue| issue.rule_id == "location.conflicting_presence")
    );
}

#[test]
fn unknown_times_do_not_create_presence_conflicts() {
    let mut a = scene("s1", Some("berlin"), None, None);
    a.character_ids = vec!["anna".into()];
    let mut b = scene("s2", Some("hamburg"), None, None);
    b.character_ids = vec!["anna".into()];

    let issues = run(
        &[character("anna", "Anna")],
        &[location("berlin", "Berlin"), location("hamburg", "Hamburg")],
        &[a, b],
        &[],
        &[],
        &[],
    );

    assert!(
        !issues
            .iter()
            .any(|issue| issue.rule_id == "location.conflicting_presence")
    );
}

#[test]
fn reports_negative_travel_duration() {
    let mut movement = Movement::new("anna", "berlin");
    movement.start_time = StoryTime::from_scene(Some("2026-05-12"), Some("12:00"));
    movement.arrival_time = Some(StoryTime::from_scene(Some("2026-05-12"), Some("08:00")));

    let issues = run(
        &[character("anna", "Anna")],
        &[location("berlin", "Berlin")],
        &[],
        &[],
        &[],
        &[movement],
    );

    assert!(
        issues
            .iter()
            .any(|issue| issue.rule_id == "time.negative_travel_duration")
    );
}

#[test]
fn reports_event_before_predecessor_and_cycles() {
    let mut first = StoryEvent::new("Erstes");
    first.id = "e1".into();
    first.time = StoryTime::from_scene(Some("2026-05-12"), Some("12:00"));

    let mut second = StoryEvent::new("Zweites");
    second.id = "e2".into();
    second.time = StoryTime::from_scene(Some("2026-05-12"), Some("08:00"));
    second.previous_event_ids = vec!["e1".into()];

    let issues = run(&[], &[], &[], &[], &[first.clone(), second], &[]);
    assert!(
        issues
            .iter()
            .any(|issue| issue.rule_id == "time.event_before_predecessor")
    );

    first.previous_event_ids = vec!["e2".into()];
    let third = StoryEvent {
        id: "e2".into(),
        previous_event_ids: vec!["e1".into()],
        ..StoryEvent::new("Zweites")
    };
    let issues = run(&[], &[], &[], &[], &[first, third], &[]);
    assert!(
        issues
            .iter()
            .any(|issue| issue.rule_id == "time.cyclic_event_dependency")
    );
}

#[test]
fn reports_duplicate_and_conflicting_relationships() {
    let mut a = Relationship::new("anna", "ben", "friend");
    a.id = "r1".into();
    let mut b = Relationship::new("ben", "anna", "Freund");
    b.id = "r2".into();
    let mut c = Relationship::new("anna", "ben", "enemy");
    c.id = "r3".into();

    let issues = run(
        &[character("anna", "Anna"), character("ben", "Ben")],
        &[],
        &[],
        &[a, b, c],
        &[],
        &[],
    );

    assert!(
        issues
            .iter()
            .any(|issue| issue.rule_id == "relationship.duplicate")
    );
    assert!(
        issues
            .iter()
            .any(|issue| issue.rule_id == "relationship.conflicting_type")
    );
}

#[test]
fn issues_are_deterministically_sorted() {
    let mut s = scene("s1", None, None, None);
    s.character_ids = vec!["ghost".into()];
    let issues = run(&[], &[], &[s], &[], &[], &[]);
    let sorted = {
        let mut copy = issues.clone();
        copy.sort_by(|a, b| {
            let rank = |severity: ContinuitySeverity| match severity {
                ContinuitySeverity::Error => 0,
                ContinuitySeverity::Warning => 1,
                ContinuitySeverity::Info => 2,
            };
            rank(a.severity)
                .cmp(&rank(b.severity))
                .then_with(|| a.rule_id.cmp(&b.rule_id))
                .then_with(|| a.id.cmp(&b.id))
        });
        copy
    };
    assert_eq!(issues, sorted);
}
