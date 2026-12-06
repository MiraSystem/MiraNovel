use crate::core::project_container::{FormatDetector, ProjectFormat, SessionManager};
use crate::core::{BackupManager, CoreError, CoreResult, ProjectIo};
use std::path::{Path, PathBuf};

/// Importiert eine explizit ausgewählte `.miranovel`-Datei.
///
/// Unterstützte Formate:
/// - **ContainerFile** (Magic Header `MIRANOVEL`): Wird als Container-Session geöffnet.
///   Gibt den Pfad der privaten Arbeitskopie zurück.
/// - **LegacyZipArchive** (altes ZIP-Backup): Wird wie bisher entpackt und als
///   Projektordner importiert.
/// - Verzeichnisse oder andere Dateitypen werden mit einem Fehler abgewiesen.
pub fn import_project_file(source: &Path) -> CoreResult<PathBuf> {
    if !source.is_file() || source.extension().and_then(|s| s.to_str()) != Some("miranovel") {
        return Err(CoreError::InvalidProject {
            path: source.display().to_string(),
            message: "Bitte eine .miranovel-Projektdatei auswählen (keinen Ordner).".into(),
        });
    }

    match FormatDetector::detect(source) {
        ProjectFormat::ContainerFile => {
            // Neues Containerformat: Als Session-Arbeitskopie öffnen
            let session =
                SessionManager::open_session(source).map_err(|e| CoreError::InvalidProject {
                    path: source.display().to_string(),
                    message: format!("Container konnte nicht geöffnet werden: {e}"),
                })?;
            Ok(session.work_dir)
        }

        ProjectFormat::LegacyZipArchive => {
            // Altes ZIP-Backup: klassisch extrahieren und als Ordner importieren
            import_legacy_zip(source)
        }

        ProjectFormat::LegacyDirectory | ProjectFormat::Unknown => Err(CoreError::InvalidProject {
            path: source.display().to_string(),
            message: "Unbekanntes oder nicht unterstütztes Projektformat. \
                Nur .miranovel-Dateien (Container oder ZIP-Backup) werden akzeptiert."
                .into(),
        }),
    }
}

/// Klassischer ZIP-Import (Abwärtskompatibilität für alte Backups).
fn import_legacy_zip(source: &Path) -> CoreResult<PathBuf> {
    let parent = source.parent().ok_or_else(|| CoreError::InvalidProject {
        path: source.display().to_string(),
        message: "Projektdatei besitzt kein Elternverzeichnis.".into(),
    })?;
    let staging = tempfile::Builder::new()
        .prefix(".mn_import_")
        .tempdir_in(parent)?;
    let extracted = BackupManager::restore_backup(source, staging.path())?;

    // Archive mit Dateien direkt an der Wurzel oder mit einem einzelnen Projektordner.
    let root = if extracted.join("project.json").is_file() {
        extracted
    } else {
        let candidates: Vec<_> = std::fs::read_dir(&extracted)?
            .filter_map(Result::ok)
            .map(|e| e.path())
            .filter(|p| p.is_dir() && p.join("project.json").is_file())
            .collect();
        if candidates.len() != 1 {
            return Err(CoreError::InvalidProject {
                path: source.display().to_string(),
                message: "Das Archiv enthält kein eindeutig erkennbares MiraNovel-Projekt.".into(),
            });
        }
        candidates[0].clone()
    };
    ProjectIo::open_project(&root)?;

    let stem = source
        .file_stem()
        .and_then(|s| s.to_str())
        .unwrap_or("Projekt");
    let mut index = 1;
    loop {
        let destination = parent.join(format!("{stem}_import_{index}.miranovel"));
        if destination.exists() {
            index += 1;
            continue;
        }
        match std::fs::rename(&root, &destination) {
            Ok(()) => return Ok(destination),
            Err(e) if e.kind() == std::io::ErrorKind::AlreadyExists => {
                index += 1;
                continue;
            }
            Err(e) => {
                if destination.exists() {
                    index += 1;
                    continue;
                }
                return Err(e.into());
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::core::project_container::{ContainerWriter, FormatDetector, ProjectFormat};

    #[test]
    fn imports_legacy_zip_without_changing_original_or_overwriting_an_import() {
        let temp = tempfile::tempdir().unwrap();
        let project = ProjectIo::create_project(temp.path(), "Roman", None).unwrap();
        let backup = BackupManager::create_backup(&project, None, 10).unwrap();
        let file = temp.path().join("Roman.miranovel.file.miranovel");
        std::fs::copy(backup, &file).unwrap();
        let original = std::fs::read(&file).unwrap();
        let first = import_project_file(&file).unwrap();
        let second = import_project_file(&file).unwrap();
        assert_ne!(first, second);
        assert_eq!(std::fs::read(file).unwrap(), original);
        // Legacy-ZIP liefert Ordner zurück, kein Container
        assert!(first.is_dir());
        assert!(ProjectIo::open_project(&first).is_ok());
    }

    #[test]
    fn imports_container_file_as_session() {
        let temp = tempfile::tempdir().unwrap();
        // Zunächst Projektordner erstellen und als Container speichern
        let project_dir = ProjectIo::create_project(temp.path(), "ContainerTest", None).unwrap();
        let container = temp.path().join("ContainerTest_c.miranovel");
        ContainerWriter::write_from_dir(&project_dir, &container, "ContainerTest").unwrap();
        assert_eq!(
            FormatDetector::detect(&container),
            ProjectFormat::ContainerFile
        );

        // Import → muss als Arbeitskopie zurückgegeben werden
        let work_dir = import_project_file(&container).unwrap();
        assert!(work_dir.is_dir());
        assert!(work_dir.join("project.json").exists());
        assert!(ProjectIo::open_project(&work_dir).is_ok());
    }

    #[test]
    fn rejects_directories_other_extensions_and_invalid_archives() {
        let temp = tempfile::tempdir().unwrap();
        let project = ProjectIo::create_project(temp.path(), "Roman", None).unwrap();
        assert!(import_project_file(&project).is_err());
        let wrong = temp.path().join("Roman.zip");
        std::fs::write(&wrong, b"invalid").unwrap();
        assert!(import_project_file(&wrong).is_err());
        let bad = temp.path().join("Roman2.miranovel");
        std::fs::write(&bad, b"invalid").unwrap();
        assert!(import_project_file(&bad).is_err());
        assert!(!temp.path().join("Roman2_import_1.miranovel").exists());
    }
}
