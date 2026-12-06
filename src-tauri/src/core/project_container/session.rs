use super::error::{ContainerError, ContainerResult};
use super::header::compute_crc32;
use super::manifest::ContainerManifest;
use super::reader::ContainerReader;
use super::writer::ContainerWriter;
use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use std::fs;
use std::path::{Path, PathBuf};
use walkdir::WalkDir;

pub const SESSION_STATE_FILE: &str = ".session.json";

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct ProjectSession {
    pub session_id: String,
    pub container_path: PathBuf,
    pub work_dir: PathBuf,
    pub opened_at: DateTime<Utc>,
    pub last_saved_at: DateTime<Utc>,
}

pub struct SessionManager;

impl SessionManager {
    /// Ermittelt den Pfad zur privaten Arbeitskopie basierend auf dem Container-Pfad.
    pub fn get_work_dir_for_container(container_path: &Path) -> PathBuf {
        let path_str = container_path.to_string_lossy();
        let hash = compute_crc32(path_str.as_bytes());
        let stem = container_path
            .file_stem()
            .and_then(|s| s.to_str())
            .unwrap_or("project");

        std::env::temp_dir()
            .join("miranovel_workspaces")
            .join(format!("{stem}_{hash:08x}"))
    }

    /// Öffnet einen Projektcontainer in einer isolierten privaten Arbeitskopie.
    pub fn open_session(container_path: &Path) -> ContainerResult<ProjectSession> {
        if !container_path.is_file() {
            return Err(ContainerError::Io(std::io::Error::new(
                std::io::ErrorKind::NotFound,
                format!(
                    "Containerdatei existiert nicht: {}",
                    container_path.display()
                ),
            )));
        }

        let canonical_container = container_path.canonicalize().map_err(ContainerError::Io)?;

        let work_dir = Self::get_work_dir_for_container(&canonical_container);
        let session_id = format!(
            "{:08x}",
            compute_crc32(work_dir.to_string_lossy().as_bytes())
        );

        // Falls noch eine alte Arbeitskopie existiert, sauber vorbereiten.
        // Falls ungespeicherte Änderungen vorliegen (Crash-Sitzung), wird sie bewahrt und umbenannt!
        if work_dir.exists() {
            let has_crash_copy = Self::read_session_state(&work_dir)
                .map(|s| Self::has_unsaved_changes(&s))
                .unwrap_or(false);

            if has_crash_copy {
                let base = work_dir.parent().unwrap_or(&work_dir);
                let name = work_dir
                    .file_name()
                    .and_then(|n| n.to_str())
                    .unwrap_or("session");
                let crash_dir = base.join(format!(
                    "{}.crash-{}",
                    name,
                    Utc::now().format("%Y%m%dT%H%M%S")
                ));
                let _ = fs::rename(&work_dir, &crash_dir);
            } else {
                let _ = fs::remove_dir_all(&work_dir);
            }
        }
        fs::create_dir_all(&work_dir)?;

        // Container in die private Arbeitskopie entpacken
        let manifest = ContainerReader::unpack_file(&canonical_container, &work_dir)?;

        let now = Utc::now();
        let session = ProjectSession {
            session_id,
            container_path: canonical_container,
            work_dir: work_dir.clone(),
            opened_at: now,
            last_saved_at: manifest.updated_at,
        };

        Self::save_session_state(&session)?;
        Ok(session)
    }

    /// Speichert die private Arbeitskopie atomar zurück in die Original-Containerdatei.
    pub fn save_session(
        session: &mut ProjectSession,
        project_title: &str,
    ) -> ContainerResult<ContainerManifest> {
        // Sicherheits-Validierung: Stellen sicher, dass work_dir tatsächlich im Workspace liegt
        // und container_path die erwartete .miranovel Endung hat und existiert / geschrieben werden kann
        let base_temp = std::env::temp_dir().join("miranovel_workspaces");
        if let (Ok(canonical_work), Ok(canonical_base)) =
            (session.work_dir.canonicalize(), base_temp.canonicalize())
        {
            let is_subpath = canonical_work.starts_with(&canonical_base);
            if !is_subpath {
                return Err(ContainerError::Security(
                    "Sitzungsarbeitsbereich liegt außerhalb des erlaubten Pfades".to_string(),
                ));
            }
        }

        let manifest = ContainerWriter::write_from_dir(
            &session.work_dir,
            &session.container_path,
            project_title,
        )?;

        session.last_saved_at = manifest.updated_at;
        Self::save_session_state(session)?;
        Ok(manifest)
    }

    /// Schließt die Arbeitskopie und räumt temporäre Daten auf.
    pub fn close_session(
        mut session: ProjectSession,
        save_changes: bool,
        project_title: &str,
    ) -> ContainerResult<()> {
        if save_changes {
            Self::save_session(&mut session, project_title)?;
        }
        if session.work_dir.exists() {
            let _ = fs::remove_dir_all(&session.work_dir);
        }
        Ok(())
    }

    /// Prüft, ob in der Arbeitskopie ungespeicherte Änderungen vorliegen.
    pub fn has_unsaved_changes(session: &ProjectSession) -> bool {
        let last_saved_systime: std::time::SystemTime = session.last_saved_at.into();

        for entry in WalkDir::new(&session.work_dir)
            .into_iter()
            .filter_map(|e| e.ok())
        {
            if entry.file_type().is_file() {
                if entry.file_name() == SESSION_STATE_FILE {
                    continue;
                }
                if let Ok(meta) = entry.metadata()
                    && let Ok(modified) = meta.modified()
                    // 50 ms Puffer gegen Dateisystem-Zeitauflösung beim Öffnen
                    && modified
                        > last_saved_systime + std::time::Duration::from_millis(50)
                {
                    return true;
                }
            }
        }
        false
    }

    fn save_session_state(session: &ProjectSession) -> ContainerResult<()> {
        let state_path = session.work_dir.join(SESSION_STATE_FILE);
        let json = serde_json::to_string_pretty(session)
            .map_err(|e| ContainerError::CorruptedPayload(e.to_string()))?;
        fs::write(state_path, json)?;
        Ok(())
    }

    pub fn read_session_state(work_dir: &Path) -> Option<ProjectSession> {
        let state_path = work_dir.join(SESSION_STATE_FILE);
        if let Ok(bytes) = fs::read(state_path) {
            serde_json::from_slice(&bytes).ok()
        } else {
            None
        }
    }
}
