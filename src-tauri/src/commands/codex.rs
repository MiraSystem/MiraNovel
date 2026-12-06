use super::validation::{validate_node_id, validate_project_path};
use crate::core::io::CodexIo;
use crate::core::models::CodexEntry;
use std::path::Path;

#[tauri::command]
pub(crate) fn list_codex_entries(project_dir: String) -> Result<Vec<CodexEntry>, String> {
    let path = validate_project_path(Path::new(&project_dir))?;
    CodexIo::list_entries(&path).map_err(|e| e.to_string())
}

#[tauri::command]
pub(crate) fn save_codex_entry(project_dir: String, entry: CodexEntry) -> Result<(), String> {
    let path = validate_project_path(Path::new(&project_dir))?;
    validate_node_id(&entry.frontmatter.id)?;
    CodexIo::save_entry(&path, &entry).map_err(|e| e.to_string())
}

#[tauri::command]
pub(crate) fn delete_codex_entry(project_dir: String, id: String) -> Result<(), String> {
    let path = validate_project_path(Path::new(&project_dir))?;
    validate_node_id(&id)?;
    CodexIo::delete_entry(&path, &id).map_err(|e| e.to_string())
}
