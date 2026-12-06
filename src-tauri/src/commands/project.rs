use super::validation::{validate_project_path, validate_workspace_dir};
use crate::core::importers::ScrivenerImporter;
use crate::core::models::{Binder, Project};
use crate::core::project_container::{
    ContainerWriter, FormatDetector, ProjectFormat, RecoverableSession, RecoveryManager,
    SessionManager,
};
use crate::core::{self, ProjectIo};
use std::path::Path;

#[tauri::command]
pub(crate) fn create_project(
    parent_dir: String,
    title: String,
    author: Option<String>,
    as_container: Option<bool>,
) -> Result<String, String> {
    let parent = Path::new(&parent_dir);

    if as_container == Some(true) {
        // Containerformat: Projekt zunächst in ein temporäres Verzeichnis anlegen,
        // dann als .miranovel-Datei packen und als Session-Arbeitskopie öffnen.
        let tmp_dir = tempfile::Builder::new()
            .prefix(".mn_create_")
            .tempdir_in(parent)
            .map_err(|e| e.to_string())?;

        let clean_name = title
            .trim()
            .replace(['\\', '/', ':', '*', '?', '"', '<', '>', '|'], "_");
        let project_dir = tmp_dir.path().join(format!("{}.miranovel", clean_name));
        std::fs::create_dir_all(&project_dir).map_err(|e| e.to_string())?;

        ProjectIo::create_project_in_existing_dir(&project_dir, &title, author.clone())
            .map_err(|e| e.to_string())?;

        // Zielcontainerdatei bestimmen (Eindeutigkeit sicherstellen)
        let mut container_path = parent.join(format!("{}.miranovel", clean_name));
        if container_path.exists() {
            let mut idx = 1u32;
            loop {
                let cand = parent.join(format!("{}_{}.miranovel", clean_name, idx));
                if !cand.exists() {
                    container_path = cand;
                    break;
                }
                idx += 1;
            }
        }

        ContainerWriter::write_from_dir(&project_dir, &container_path, &title)
            .map_err(|e| e.to_string())?;

        // Als Container-Session öffnen → gibt die Arbeitskopie zurück
        let session = SessionManager::open_session(&container_path).map_err(|e| e.to_string())?;
        return Ok(session.work_dir.display().to_string());
    }

    // Klassiches Ordner-Format (Abwärtskompatibilität)
    ProjectIo::create_project(parent, &title, author)
        .map(|p| p.display().to_string())
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub(crate) fn import_project_file(file_path: String) -> Result<String, String> {
    core::importers::project_file::import_project_file(Path::new(&file_path))
        .map(|p| p.display().to_string())
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub(crate) fn open_project(project_dir: String) -> Result<(Project, Binder, String), String> {
    let raw_path = Path::new(&project_dir);
    let resolved_path = if raw_path.is_file() {
        match raw_path.file_name().and_then(|n| n.to_str()) {
            Some("project.json") | Some("binder.json") => {
                raw_path.parent().unwrap_or(raw_path).to_path_buf()
            }
            _ if raw_path.extension().and_then(|e| e.to_str()) == Some("miranovel") => {
                match FormatDetector::detect(raw_path) {
                    ProjectFormat::ContainerFile => {
                        let session =
                            SessionManager::open_session(raw_path).map_err(|e| e.to_string())?;
                        session.work_dir
                    }
                    _ => core::importers::project_file::import_project_file(raw_path)
                        .map_err(|e| e.to_string())?,
                }
            }
            _ => raw_path.to_path_buf(),
        }
    } else if raw_path.is_dir() && !raw_path.join("project.json").exists() {
        match raw_path.parent() {
            Some(parent) if parent.join("project.json").exists() => parent.to_path_buf(),
            _ => raw_path.to_path_buf(),
        }
    } else {
        raw_path.to_path_buf()
    };

    let path = validate_project_path(&resolved_path)?;
    let (project, binder) = ProjectIo::open_project(&path).map_err(|e| e.to_string())?;
    Ok((project, binder, path.display().to_string()))
}

#[tauri::command]
pub(crate) fn save_project(
    project_dir: String,
    project: Project,
    binder: Binder,
) -> Result<(), String> {
    let path = validate_project_path(Path::new(&project_dir))?;
    ProjectIo::save_project_config(&path, &project)
        .map_err(|e| format!("Fehler beim Speichern der Konfiguration: {}", e))?;
    ProjectIo::save_binder(&path, &binder)
        .map_err(|e| format!("Fehler beim Speichern des Binders: {}", e))?;

    // Falls dieser Arbeitsbereich zu einer aktiven Container-Session gehört,
    // wird die .miranovel-Datei atomar synchronisiert.
    if let Some(mut session) =
        crate::core::project_container::SessionManager::read_session_state(&path)
    {
        crate::core::project_container::SessionManager::save_session(&mut session, &project.title)
            .map_err(|e| format!("Fehler beim Synchronisieren des Containers: {}", e))?;
    }

    Ok(())
}

#[tauri::command]
pub(crate) async fn import_scrivener_project(
    scriv_path: String,
    target_parent_dir: String,
) -> Result<String, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let s_path = Path::new(&scriv_path);
        let t_path = Path::new(&target_parent_dir);
        ScrivenerImporter::import(s_path, t_path)
            .map(|p| p.display().to_string())
            .map_err(|e| e.to_string())
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
pub(crate) fn check_crashed_sessions() -> Result<Vec<RecoverableSession>, String> {
    let _ = RecoveryManager::cleanup_stale_sessions(7);
    Ok(RecoveryManager::scan_crashed_sessions())
}

#[tauri::command]
pub(crate) fn recover_session(work_dir: String, project_title: String) -> Result<String, String> {
    let safe_dir = validate_workspace_dir(Path::new(&work_dir))?;
    let session =
        RecoveryManager::recover_session(&safe_dir, &project_title).map_err(|e| e.to_string())?;
    Ok(session.work_dir.display().to_string())
}

#[tauri::command]
pub(crate) fn discard_crashed_session(work_dir: String) -> Result<(), String> {
    let safe_dir = validate_workspace_dir(Path::new(&work_dir))?;
    RecoveryManager::discard_crashed_session(&safe_dir).map_err(|e| e.to_string())
}
