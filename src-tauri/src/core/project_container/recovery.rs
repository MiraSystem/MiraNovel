use super::error::{ContainerError, ContainerResult};
use super::session::{ProjectSession, SESSION_STATE_FILE, SessionManager};
use serde::{Deserialize, Serialize};
use std::fs;
use std::path::{Path, PathBuf};

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct RecoverableSession {
    pub work_dir: PathBuf,
    pub container_path: PathBuf,
    pub opened_at: chrono::DateTime<chrono::Utc>,
    pub last_saved_at: chrono::DateTime<chrono::Utc>,
    pub has_unsaved_changes: bool,
}

pub struct RecoveryManager;

impl RecoveryManager {
    /// Sucht im System-Workspace-Verzeichnis nach verwaisten Sitzungen (nach App-Absturz).
    pub fn scan_crashed_sessions() -> Vec<RecoverableSession> {
        let base_dir = std::env::temp_dir().join("miranovel_workspaces");
        if !base_dir.is_dir() {
            return Vec::new();
        }

        let mut results = Vec::new();
        if let Ok(entries) = fs::read_dir(base_dir) {
            for entry in entries.filter_map(Result::ok) {
                let path = entry.path();
                if path.is_dir()
                    && path.join(SESSION_STATE_FILE).is_file()
                    && let Some(session) = SessionManager::read_session_state(&path)
                    && session.container_path.is_file()
                {
                    let has_changes = SessionManager::has_unsaved_changes(&session);
                    results.push(RecoverableSession {
                        work_dir: session.work_dir,
                        container_path: session.container_path,
                        opened_at: session.opened_at,
                        last_saved_at: session.last_saved_at,
                        has_unsaved_changes: has_changes,
                    });
                }
            }
        }
        results
    }

    /// Stellt eine verwaiste Sitzung wieder her, indem die Änderungen in den Container gesichert werden.
    pub fn recover_session(
        work_dir: &Path,
        project_title: &str,
    ) -> ContainerResult<ProjectSession> {
        let mut session = SessionManager::read_session_state(work_dir).ok_or_else(|| {
            ContainerError::Io(std::io::Error::new(
                std::io::ErrorKind::NotFound,
                format!("Keine gültige Sitzung in {}", work_dir.display()),
            ))
        })?;

        SessionManager::save_session(&mut session, project_title)?;
        Ok(session)
    }

    /// Verwirft eine verwaiste Arbeitskopie ohne Speichern.
    pub fn discard_crashed_session(work_dir: &Path) -> ContainerResult<()> {
        if work_dir.exists() {
            fs::remove_dir_all(work_dir)?;
        }
        Ok(())
    }

    /// Bereinigt alte Sitzungen, die älter als `max_age_days` Tage sind und KEINE ungespeicherten Änderungen haben.
    pub fn cleanup_stale_sessions(max_age_days: u64) -> usize {
        let base_dir = std::env::temp_dir().join("miranovel_workspaces");
        if !base_dir.is_dir() {
            return 0;
        }

        let mut cleaned = 0;
        let now = chrono::Utc::now();
        let max_age = chrono::Duration::days(max_age_days as i64);

        if let Ok(entries) = fs::read_dir(base_dir) {
            for entry in entries.filter_map(Result::ok) {
                let path = entry.path();
                if path.is_dir() && path.join(SESSION_STATE_FILE).is_file() {
                    let should_remove =
                        SessionManager::read_session_state(&path).is_some_and(|session| {
                            let age = now.signed_duration_since(session.opened_at);
                            age > max_age && !SessionManager::has_unsaved_changes(&session)
                        });
                    if should_remove && fs::remove_dir_all(&path).is_ok() {
                        cleaned += 1;
                    }
                }
            }
        }
        cleaned
    }
}
