use crate::core::error::{CoreError, CoreResult};
use crate::core::io::ProjectIo;
use std::path::{Path, PathBuf};

pub struct ImportValidator;

impl ImportValidator {
    pub fn validate_scrivener_package(scriv_path: &Path) -> CoreResult<PathBuf> {
        if !scriv_path.exists() {
            return Err(CoreError::InvalidProject {
                path: scriv_path.display().to_string(),
                message: "Der angegebene Scrivener-Pfad existiert nicht".into(),
            });
        }

        let manifest_path = scriv_path.join("project.scrivx");
        if !manifest_path.exists() {
            return Err(CoreError::InvalidProject {
                path: scriv_path.display().to_string(),
                message: "project.scrivx nicht im .scriv-Paket gefunden".into(),
            });
        }

        Ok(manifest_path)
    }

    pub fn find_available_target_dir(target_parent: &Path, base_name: &str) -> PathBuf {
        let clean_name = base_name
            .trim()
            .replace(['\\', '/', ':', '*', '?', '"', '<', '>', '|'], "_");

        let direct = target_parent.join(format!("{}.miranovel", clean_name));
        if !direct.exists() {
            return direct;
        }

        for idx in 1..1000 {
            let candidate = target_parent.join(format!("{} ({}).miranovel", clean_name, idx));
            if !candidate.exists() {
                return candidate;
            }
        }

        target_parent.join(format!("{}_{}.miranovel", clean_name, ulid::Ulid::new()))
    }

    pub fn verify_imported_project(project_dir: &Path) -> CoreResult<()> {
        let (project, binder) = ProjectIo::open_project(project_dir)?;
        if project.title.trim().is_empty() {
            return Err(CoreError::InvalidProject {
                path: project_dir.display().to_string(),
                message: "Importiertes Projekt besitzt keinen Titel".into(),
            });
        }

        if binder.nodes.is_empty() {
            return Err(CoreError::InvalidProject {
                path: project_dir.display().to_string(),
                message: "Importierter Binder enthält keine Dokumentknoten".into(),
            });
        }

        Ok(())
    }
}
