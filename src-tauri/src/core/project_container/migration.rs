use super::error::{ContainerError, ContainerResult};
use super::header::MAGIC_BYTES;
use super::writer::ContainerWriter;
use std::fs::{self, File};
use std::io::Read;
use std::path::{Path, PathBuf};
use zip::ZipArchive;

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum ProjectFormat {
    ContainerFile,
    LegacyDirectory,
    LegacyZipArchive,
    Unknown,
}

pub struct FormatDetector;

impl FormatDetector {
    /// Erkennt automatisch das vorliegende Projektformat eines Pfades.
    pub fn detect(path: &Path) -> ProjectFormat {
        if path.is_dir() {
            if path.join("project.json").exists() && path.join("binder.json").exists() {
                ProjectFormat::LegacyDirectory
            } else {
                ProjectFormat::Unknown
            }
        } else if path.is_file() {
            let mut buf = [0u8; 9];
            if let Ok(mut f) = File::open(path)
                && f.read_exact(&mut buf).is_ok()
            {
                if &buf == MAGIC_BYTES {
                    return ProjectFormat::ContainerFile;
                }
                if &buf[0..4] == b"PK\x03\x04" {
                    return ProjectFormat::LegacyZipArchive;
                }
            }
            ProjectFormat::Unknown
        } else {
            ProjectFormat::Unknown
        }
    }
}

pub struct ProjectMigrator;

impl ProjectMigrator {
    /// Konvertiert einen bestehenden Projektordner verlustfrei in eine `.miranovel`-Containerdatei.
    ///
    /// Das Originalverzeichnis wird niemals gelöscht.
    pub fn convert_directory_to_container(
        source_dir: &Path,
        target_container: Option<&Path>,
        project_title: &str,
    ) -> ContainerResult<PathBuf> {
        if FormatDetector::detect(source_dir) != ProjectFormat::LegacyDirectory {
            return Err(ContainerError::CorruptedPayload(
                "Quellverzeichnis ist kein valider MiraNovel-Projektordner".into(),
            ));
        }

        let target_path = match target_container {
            Some(t) => t.to_path_buf(),
            None => {
                let parent = source_dir.parent().unwrap_or(Path::new("."));
                let stem = source_dir
                    .file_stem()
                    .and_then(|s| s.to_str())
                    .unwrap_or("Projekt");

                let mut cand = parent.join(format!("{stem}.file.miranovel"));
                if cand.exists() {
                    let mut i = 1;
                    loop {
                        cand = parent.join(format!("{stem}_{i}.miranovel"));
                        if !cand.exists() {
                            break;
                        }
                        i += 1;
                    }
                }
                cand
            }
        };

        ContainerWriter::write_from_dir(source_dir, &target_path, project_title)?;
        Ok(target_path)
    }

    /// Konvertiert ein bisheriges ZIP-Backup-Archiv in einen modernen `.miranovel`-Container.
    pub fn convert_legacy_zip_to_container(
        zip_file: &Path,
        target_container: Option<&Path>,
        project_title: &str,
    ) -> ContainerResult<PathBuf> {
        let parent = zip_file.parent().unwrap_or(Path::new("."));
        let staging = tempfile::Builder::new()
            .prefix(".mn_migr_")
            .tempdir_in(parent)?;

        // ZIP entpacken
        let file = File::open(zip_file)?;
        let mut archive = ZipArchive::new(file)
            .map_err(|e| ContainerError::CorruptedPayload(format!("ZIP-Lesefehler: {e}")))?;

        archive
            .extract(staging.path())
            .map_err(|e| ContainerError::CorruptedPayload(format!("Extraktionsfehler: {e}")))?;

        // Finden des tatsächlichen Projektordners (Wurzel oder Unterordner)
        let project_root = if staging.path().join("project.json").exists() {
            staging.path().to_path_buf()
        } else {
            let mut found = None;
            for entry in fs::read_dir(staging.path())?.filter_map(|e| e.ok()) {
                if entry.path().is_dir() && entry.path().join("project.json").exists() {
                    found = Some(entry.path());
                    break;
                }
            }
            found.ok_or_else(|| {
                ContainerError::CorruptedPayload(
                    "Das Archiv enthält kein valides MiraNovel-Projekt".into(),
                )
            })?
        };

        let target_path = match target_container {
            Some(t) => t.to_path_buf(),
            None => {
                let stem = zip_file
                    .file_stem()
                    .and_then(|s| s.to_str())
                    .unwrap_or("Projekt");
                parent.join(format!("{stem}.miranovel"))
            }
        };

        ContainerWriter::write_from_dir(&project_root, &target_path, project_title)?;
        Ok(target_path)
    }
}
