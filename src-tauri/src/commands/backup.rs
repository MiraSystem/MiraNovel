use super::validation::validate_project_path;
use crate::core::backup::BackupManager;
use std::path::Path;

#[tauri::command]
pub(crate) async fn create_backup(
    project_dir: String,
    backup_dir: Option<String>,
    max_backups: Option<usize>,
) -> Result<String, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let path = validate_project_path(Path::new(&project_dir))?;
        let custom_backup_path = backup_dir.as_deref().map(Path::new);
        let max = max_backups.unwrap_or(10);
        BackupManager::create_backup(&path, custom_backup_path, max)
            .map(|p| p.display().to_string())
            .map_err(|e| e.to_string())
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
pub(crate) async fn restore_backup(
    zip_path: String,
    target_parent_dir: String,
) -> Result<String, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let z_path = Path::new(&zip_path);
        let target = Path::new(&target_parent_dir);
        BackupManager::restore_backup(z_path, target)
            .map(|p| p.display().to_string())
            .map_err(|e| e.to_string())
    })
    .await
    .map_err(|e| e.to_string())?
}
