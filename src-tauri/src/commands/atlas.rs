use super::validation::validate_project_path;
use crate::core::atlas::models::{AtlasData, Movement, StoryEvent};
use crate::core::atlas::repository::{AtlasSnapshot, LegacyMigrationResult};
use crate::core::atlas::services::{
    AtlasTimeline, CharacterAppearances, LocationAppearances, scene_service::AtlasScene,
};
use crate::core::atlas::{AtlasRepository, ContinuityIssue};
use std::path::{Path, PathBuf};

fn project(path: &str) -> Result<PathBuf, String> {
    validate_project_path(Path::new(path))
}

#[tauri::command]
pub(crate) fn load_atlas(project_dir: String) -> Result<AtlasSnapshot, String> {
    AtlasRepository::snapshot(&project(&project_dir)?).map_err(|error| error.to_string())
}

#[tauri::command]
pub(crate) fn save_atlas(project_dir: String, data: AtlasData) -> Result<AtlasSnapshot, String> {
    let path = project(&project_dir)?;
    AtlasRepository::save(&path, &data).map_err(|error| error.to_string())?;
    AtlasRepository::snapshot(&path).map_err(|error| error.to_string())
}

#[tauri::command]
pub(crate) fn load_scene_index(project_dir: String) -> Result<Vec<AtlasScene>, String> {
    crate::core::atlas::services::build_scene_index(&project(&project_dir)?)
        .map_err(|error| error.to_string())
}

#[tauri::command]
pub(crate) fn run_continuity_check(project_dir: String) -> Result<Vec<ContinuityIssue>, String> {
    AtlasRepository::run_continuity_check(&project(&project_dir)?)
        .map_err(|error| error.to_string())
}

#[tauri::command]
pub(crate) fn migrate_legacy_relationships(
    project_dir: String,
) -> Result<LegacyMigrationResult, String> {
    AtlasRepository::migrate_legacy_relationships(&project(&project_dir)?)
        .map_err(|error| error.to_string())
}

#[tauri::command]
pub(crate) fn get_character_appearances(
    project_dir: String,
    character_id: String,
) -> Result<CharacterAppearances, String> {
    AtlasRepository::character_appearances(&project(&project_dir)?, &character_id)
        .map_err(|error| error.to_string())
}

#[tauri::command]
pub(crate) fn get_location_appearances(
    project_dir: String,
    location_id: String,
) -> Result<LocationAppearances, String> {
    AtlasRepository::location_appearances(&project(&project_dir)?, &location_id)
        .map_err(|error| error.to_string())
}

#[tauri::command]
pub(crate) fn get_atlas_timeline(project_dir: String) -> Result<AtlasTimeline, String> {
    AtlasRepository::timeline(&project(&project_dir)?).map_err(|error| error.to_string())
}

#[tauri::command]
pub(crate) fn list_atlas_names(project_dir: String) -> Result<Vec<String>, String> {
    AtlasRepository::proper_names(&project(&project_dir)?).map_err(|error| error.to_string())
}

#[tauri::command]
pub(crate) fn create_story_event(
    project_dir: String,
    event: StoryEvent,
) -> Result<AtlasSnapshot, String> {
    let path = project(&project_dir)?;
    let mut data = AtlasRepository::load(&path).map_err(|error| error.to_string())?;
    data.events.push(event);
    AtlasRepository::save(&path, &data).map_err(|error| error.to_string())?;
    AtlasRepository::snapshot(&path).map_err(|error| error.to_string())
}

#[tauri::command]
pub(crate) fn create_movement(
    project_dir: String,
    movement: Movement,
) -> Result<AtlasSnapshot, String> {
    let path = project(&project_dir)?;
    let mut data = AtlasRepository::load(&path).map_err(|error| error.to_string())?;
    data.movements.push(movement);
    AtlasRepository::save(&path, &data).map_err(|error| error.to_string())?;
    AtlasRepository::snapshot(&path).map_err(|error| error.to_string())
}
