use super::validation::{validate_node_id, validate_project_path};
use crate::core::io::{SnapshotIo, SnapshotMeta};
use std::path::Path;

#[tauri::command]
pub(crate) fn create_snapshot(
    project_dir: String,
    node_id: String,
    description: Option<String>,
) -> Result<SnapshotMeta, String> {
    let path = validate_project_path(Path::new(&project_dir))?;
    validate_node_id(&node_id)?;
    SnapshotIo::create_snapshot(&path, &node_id, description).map_err(|e| e.to_string())
}

#[tauri::command]
pub(crate) fn list_snapshots(
    project_dir: String,
    node_id: String,
) -> Result<Vec<SnapshotMeta>, String> {
    let path = validate_project_path(Path::new(&project_dir))?;
    validate_node_id(&node_id)?;
    SnapshotIo::list_snapshots(&path, &node_id).map_err(|e| e.to_string())
}

#[tauri::command]
pub(crate) fn read_snapshot(
    project_dir: String,
    node_id: String,
    timestamp: String,
) -> Result<String, String> {
    let path = validate_project_path(Path::new(&project_dir))?;
    validate_node_id(&node_id)?;
    validate_node_id(&timestamp)?;
    SnapshotIo::read_snapshot(&path, &node_id, &timestamp).map_err(|e| e.to_string())
}

#[tauri::command]
pub(crate) fn restore_snapshot(
    project_dir: String,
    node_id: String,
    timestamp: String,
) -> Result<(), String> {
    let path = validate_project_path(Path::new(&project_dir))?;
    validate_node_id(&node_id)?;
    validate_node_id(&timestamp)?;
    SnapshotIo::restore_snapshot(&path, &node_id, &timestamp).map_err(|e| e.to_string())
}
