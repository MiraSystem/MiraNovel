use super::error::{ContainerError, ContainerResult};
use super::header::ContainerHeader;
use super::manifest::{ContainerManifest, MANIFEST_FILE_NAME};
use std::fs::{self, File};
use std::io::Write;
use std::path::Path;
use walkdir::WalkDir;
use zip::ZipWriter;
use zip::write::SimpleFileOptions;

pub struct ContainerWriter;

impl ContainerWriter {
    /// Packt einen MiraNovel-Projektordner atomar in eine `.miranovel`-Containerdatei.
    ///
    /// Garantiert Transaktionssicherheit:
    /// - Zuerst wird eine temporäre Datei im Zielverzeichnis angelegt (`.mn_pkg_*`).
    /// - Bei Erfolg wird die Datei atomar an den Zielort verschoben (`persist`).
    /// - Bei Fehlern wird die temporäre Datei verworfen; bestehende Dateien bleiben unangetastet.
    pub fn write_from_dir(
        source_dir: &Path,
        destination_file: &Path,
        project_title: &str,
    ) -> ContainerResult<ContainerManifest> {
        // 1. Validierung der Mindeststruktur vor dem Packen
        if !source_dir.join("project.json").exists() || !source_dir.join("binder.json").exists() {
            return Err(ContainerError::CorruptedPayload(
                "Quellverzeichnis enthält keine gültige project.json und binder.json".into(),
            ));
        }

        // 2. Statistiken ermitteln
        let (file_count, word_count, char_count) = Self::collect_project_stats(source_dir);
        let manifest = ContainerManifest::new(project_title, file_count, word_count, char_count);
        let manifest_bytes = manifest
            .to_json_bytes()
            .map_err(|e| ContainerError::CorruptedPayload(format!("Manifest-Fehler: {e}")))?;

        // 3. ZIP-Payload im Speicher erstellen
        let mut zip_buffer = Vec::with_capacity(65536);
        {
            let mut zip = ZipWriter::new(std::io::Cursor::new(&mut zip_buffer));
            let file_options =
                SimpleFileOptions::default().compression_method(zip::CompressionMethod::Deflated);
            let dir_options =
                SimpleFileOptions::default().compression_method(zip::CompressionMethod::Stored);

            // Manifest an erster Stelle ablegen
            zip.start_file(MANIFEST_FILE_NAME, file_options)?;
            zip.write_all(&manifest_bytes)?;

            for entry in WalkDir::new(source_dir).into_iter().filter_map(|e| e.ok()) {
                let path = entry.path();
                if path == source_dir {
                    continue;
                }

                let rel_path = path
                    .strip_prefix(source_dir)
                    .map_err(|e| ContainerError::CorruptedPayload(e.to_string()))?;
                let rel_str = rel_path.to_string_lossy().replace('\\', "/");

                // Temporäre oder versteckte Systemdateien ignorieren
                if rel_str.starts_with('.')
                    || rel_str.contains("/.")
                    || rel_str == MANIFEST_FILE_NAME
                {
                    continue;
                }

                if entry.file_type().is_dir() {
                    zip.add_directory(format!("{rel_str}/"), dir_options)?;
                } else if entry.file_type().is_file() {
                    zip.start_file(&rel_str, file_options)?;
                    let mut src_file = File::open(path)?;
                    std::io::copy(&mut src_file, &mut zip)?;
                }
            }
            zip.finish()?;
        }

        let payload_len = zip_buffer.len() as u64;
        let header = ContainerHeader::new(payload_len);
        header.validate()?;

        // 4. Atomares Schreiben via NamedTempFile
        let parent = destination_file.parent().unwrap_or(Path::new("."));
        fs::create_dir_all(parent)?;
        let mut temp_file = tempfile::Builder::new()
            .prefix(".mn_pkg_")
            .suffix(".tmp")
            .tempfile_in(parent)?;

        header.write_to(&mut temp_file)?;
        temp_file.write_all(&zip_buffer)?;
        temp_file.flush()?;

        temp_file
            .persist(destination_file)
            .map_err(|e| ContainerError::Io(e.error))?;

        Ok(manifest)
    }

    fn collect_project_stats(source_dir: &Path) -> (usize, usize, usize) {
        let mut file_count = 0;
        let mut total_words = 0;
        let mut total_chars = 0;

        for entry in WalkDir::new(source_dir).into_iter().filter_map(|e| e.ok()) {
            if !entry.file_type().is_file() {
                continue;
            }
            file_count += 1;
            let path = entry.path();
            let is_text = path
                .extension()
                .map(|ext| ext == "miramark" || ext == "md" || ext == "txt")
                .unwrap_or(false);

            if is_text && let Ok(content) = fs::read_to_string(path) {
                total_chars += content.chars().count();
                total_words += content.split_whitespace().count();
            }
        }

        (file_count, total_words, total_chars)
    }
}
