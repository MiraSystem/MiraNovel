use crate::core::error::{CoreError, CoreResult};
use chrono::Utc;
use std::fs::{self, File};
use std::io::{Read, Write};
use std::path::{Path, PathBuf};
use walkdir::WalkDir;
use zip::write::SimpleFileOptions;
use zip::{ZipArchive, ZipWriter};

pub struct BackupManager;

const MAX_RESTORE_FILES: usize = 10_000;
const MAX_SINGLE_FILE_SIZE: u64 = 150 * 1024 * 1024; // 150 MB
const MAX_TOTAL_RESTORE_SIZE: u64 = 500 * 1024 * 1024; // 500 MB

impl BackupManager {
    /// Erstellt ein vollständiges ZIP-Archiv des Projektordners (ignoriert .cache und temporäre Dateien).
    /// Das Archiv wird zunächst in eine temporäre Datei geschrieben und nach erfolgreichem Abschluss
    /// atomar an den Zielort verschoben, um Datenkorruption bei Abstürzen zu verhindern.
    pub fn create_backup(
        project_dir: &Path,
        backup_dir: Option<&Path>,
        max_backups: usize,
    ) -> CoreResult<PathBuf> {
        let project_name = project_dir
            .file_name()
            .and_then(|n| n.to_str())
            .unwrap_or("project");

        // Standard-Backup-Verzeichnis: .miranovel_backups neben dem Projekt oder angegebenes Verzeichnis
        let dest_dir = match backup_dir {
            Some(d) => d.to_path_buf(),
            None => {
                let parent = project_dir.parent().unwrap_or(project_dir);
                parent.join(".miranovel_backups").join(project_name)
            }
        };

        fs::create_dir_all(&dest_dir)?;

        // Millisekunden-Genauigkeit zur Vermeidung von Kollisionen bei rascher Abfolge
        let timestamp = Utc::now().format("%Y%m%d_%H%M%S_%3f");
        let zip_filename = format!("{}_{}.zip", project_name, timestamp);
        let zip_path = dest_dir.join(&zip_filename);
        let temp_zip_path = dest_dir.join(format!(".tmp_{}_{}.zip", project_name, timestamp));

        // Schreibe zuerst in temporäre Datei (Atomarer Schreibvorgang)
        let write_result: CoreResult<()> = (|| {
            let file = File::create(&temp_zip_path)?;
            let mut zip = ZipWriter::new(file);

            // Separate, sichere Berechtigungen für Dateien und Verzeichnisse
            let file_options = SimpleFileOptions::default()
                .compression_method(zip::CompressionMethod::Deflated)
                .unix_permissions(0o644u32); // rw-r--r--

            let dir_options = SimpleFileOptions::default()
                .compression_method(zip::CompressionMethod::Stored) // Verzeichnisse müssen nicht komprimiert werden
                .unix_permissions(0o755u32); // rwxr-xr-x

            let mut buffer = Vec::new();

            for entry in WalkDir::new(project_dir).into_iter().filter_entry(|e| {
                let name = e.file_name().to_string_lossy();
                // .cache und temporäre Dateien ignorieren
                !name.starts_with(".cache")
                    && !name.starts_with(".mn_tmp_")
                    && !name.starts_with(".tmp_")
            }) {
                // walkdir::Error sicher in std::io::Error konvertieren
                let entry = entry.map_err(|e| {
                    let msg = e.to_string();
                    CoreError::Io(
                        e.into_io_error()
                            .unwrap_or_else(|| std::io::Error::other(msg)),
                    )
                })?;
                let path = entry.path();

                let relative_path =
                    path.strip_prefix(project_dir)
                        .map_err(|_| CoreError::InvalidProject {
                            path: path.display().to_string(),
                            message:
                                "Pfad konnte nicht relativ zum Projektverzeichnis aufgelöst werden"
                                    .into(),
                        })?;

                if relative_path.as_os_str().is_empty() {
                    continue;
                }

                // Normalisiere Pfade für Cross-Platform-Kompatibilität (Windows \ zu /)
                let path_str = relative_path.to_string_lossy().replace('\\', "/");

                if path.is_file() {
                    zip.start_file(&path_str, file_options)?;
                    let mut f = File::open(path)?;
                    f.read_to_end(&mut buffer)?;
                    zip.write_all(&buffer)?;
                    buffer.clear(); // Heap-Allokation wiederverwenden für Performance
                } else if !path_str.is_empty() {
                    zip.add_directory(&path_str, dir_options)?;
                }
            }

            zip.finish()?;
            Ok(())
        })();

        // Bei Fehler: Temporäre Datei aufräumen und Fehler weiterreichen
        if let Err(err) = write_result {
            let _ = fs::remove_file(&temp_zip_path);
            return Err(err);
        }

        // Atomares Bereitstellen des fertigen ZIP-Archivs
        fs::rename(&temp_zip_path, &zip_path)?;

        // Rotierende Bereinigung alter Backups (nur für dieses Projekt)
        Self::prune_old_backups(&dest_dir, project_name, max_backups)?;

        Ok(zip_path)
    }

    /// Behält nur die neuesten `max_backups` Archive für das angegebene Projekt.
    /// Sortiert nach Dateiname, da das Format (YYYYMMDD_HHMMSS_mmm) lexikografisch chronologisch ist.
    /// Dies ist schneller und zuverlässiger als das Auslesen von Metadaten (modified time).
    fn prune_old_backups(
        dest_dir: &Path,
        project_name: &str,
        max_backups: usize,
    ) -> CoreResult<()> {
        if max_backups == 0 {
            return Ok(());
        }

        let prefix = format!("{}_", project_name);
        let mut entries: Vec<_> = fs::read_dir(dest_dir)?
            .filter_map(|res| res.ok())
            .filter(|e| {
                let file_name = e.file_name();
                let name = file_name.to_string_lossy();
                name.starts_with(&prefix) && name.ends_with(".zip")
            })
            .collect();

        if entries.len() > max_backups {
            // Lexikografische Sortierung = Chronologische Sortierung bei diesem Namensschema
            entries.sort_by_key(|e| e.file_name().to_string_lossy().to_string());

            let remove_count = entries.len() - max_backups;
            for entry in entries.iter().take(remove_count) {
                if let Err(e) = fs::remove_file(entry.path()) {
                    eprintln!(
                        "[WARN] Altes Backup konnte nicht gelöscht werden: {} ({})",
                        entry.path().display(),
                        e
                    );
                }
            }
        }

        Ok(())
    }

    /// Stellt ein Projekt aus einem ZIP-Archiv sicher wieder her:
    /// - Überprüft Kollisionen mit bestehenden Verzeichnissen und wählt ggf. einen eindeutigen Namen
    /// - Schützt gegen Directory-Traversal (Zip Slip)
    /// - Begrenzt Dateianzahl und Entpackungsgrößen (Schutz vor Zip-Bomben)
    pub fn restore_backup(zip_path: &Path, target_parent_dir: &Path) -> CoreResult<PathBuf> {
        let file = File::open(zip_path)?;
        let mut archive = ZipArchive::new(file)?;

        // Robuster Fallback für den Ordnernamen (verhindert leere oder whitespace-only Namen)
        let folder_name = zip_path
            .file_stem()
            .and_then(|s| s.to_str())
            .map(|s| s.trim())
            .filter(|s| !s.is_empty())
            .unwrap_or("restored_project");

        // Kollisionsprüfung: falls Ziel bereits existiert, eindeutigen Ordnernamen vergeben
        let mut dest_path = target_parent_dir.join(folder_name);
        if dest_path.exists() {
            let mut counter = 1;
            loop {
                let candidate = target_parent_dir.join(format!("{}_{}", folder_name, counter));
                if !candidate.exists() {
                    dest_path = candidate;
                    break;
                }
                counter += 1;
            }
        }

        fs::create_dir_all(&dest_path)?;

        let num_files = archive.len();
        if num_files > MAX_RESTORE_FILES {
            return Err(CoreError::Backup(format!(
                "Archiv enthält zu viele Dateien ({}), maximal zulässig sind {}",
                num_files, MAX_RESTORE_FILES
            )));
        }

        let mut total_uncompressed_bytes: u64 = 0;

        for i in 0..num_files {
            let mut file = archive.by_index(i)?;

            // Zip-Slip-Schutz: enclosed_name() filtert relative Pfade wie "../.." sicher heraus
            let enclosed_rel = file.enclosed_name().ok_or_else(|| {
                CoreError::Backup(format!("Unsicherer Pfad im Backup-Archiv: {}", file.name()))
            })?;

            let outpath = dest_path.join(enclosed_rel);

            if file.name().ends_with('/') {
                fs::create_dir_all(&outpath)?;
            } else {
                let file_size = file.size();
                if file_size > MAX_SINGLE_FILE_SIZE {
                    return Err(CoreError::Backup(format!(
                        "Datei '{}' überschreitet das Größenlimit ({} Bytes)",
                        file.name(),
                        file_size
                    )));
                }

                total_uncompressed_bytes += file_size;
                if total_uncompressed_bytes > MAX_TOTAL_RESTORE_SIZE {
                    return Err(CoreError::Backup(format!(
                        "Gesamtgröße der entpackten Daten überschreitet das Limit ({} Bytes)",
                        MAX_TOTAL_RESTORE_SIZE
                    )));
                }

                // Erstelle übergeordnete Verzeichnisse, falls sie noch nicht existieren
                if let Some(p) = outpath.parent().filter(|p| !p.exists()) {
                    fs::create_dir_all(p)?;
                }

                let mut outfile = File::create(&outpath)?;
                std::io::copy(&mut file, &mut outfile)?;
            }
        }

        Ok(dest_path)
    }
}
