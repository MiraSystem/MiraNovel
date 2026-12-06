use super::validation::validate_project_path;
use crate::core::cache::{IndexDb, SearchResult};
use std::path::Path;

#[tauri::command]
pub(crate) async fn search_project(
    project_dir: String,
    query: String,
) -> Result<Vec<SearchResult>, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let path = validate_project_path(Path::new(&project_dir))?;
        let db = IndexDb::open_or_create(&path).map_err(|e| e.to_string())?;
        db.search(&query).map_err(|e| e.to_string())
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
pub(crate) async fn rebuild_index(project_dir: String) -> Result<(), String> {
    tauri::async_runtime::spawn_blocking(move || {
        let path = validate_project_path(Path::new(&project_dir))?;
        IndexDb::rebuild(&path)
            .map(|_| ())
            .map_err(|e| e.to_string())
    })
    .await
    .map_err(|e| e.to_string())?
}
