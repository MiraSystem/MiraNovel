pub mod character_service;
pub mod location_service;
pub mod relationship_service;
pub mod scene_service;
pub mod timeline_service;

pub use character_service::{
    attach_references as attach_character_references, characters_from_entries, find_character,
};
pub use location_service::{
    attach_references as attach_location_references, descendant_ids, find_location,
    locations_from_entries,
};
pub use relationship_service::{
    duplicate_groups, is_conflicting_type, relationship_ids_by_character,
    relationships_for_character,
};
pub use scene_service::{
    AtlasScene, AtlasSection, CharacterAppearances, LocationAppearances, build_scene_index,
    character_appearances, is_node_in_trash, location_appearances, ordered_manuscript_scenes,
    section_for_node,
};
pub use timeline_service::{AtlasTimeline, TimelineEntry, TimelineKind, build_timeline};
