use crate::core::error::{CoreError, CoreResult};
use std::fs;
use std::io::Write;
use std::path::Path;

/// Schreibt Daten atomar in eine Zieldatei:
/// 1. Temporäre Datei im selben Verzeichnis erstellen
/// 2. Daten schreiben und mit sync_all auf Disk flushen
/// 3. Atomar über die Zieldatei umbenennen (ersetzen)
pub fn write_atomic(dest_path: &Path, content: &[u8]) -> CoreResult<()> {
    let parent = dest_path
        .parent()
        .ok_or_else(|| CoreError::InvalidProject {
            path: dest_path.display().to_string(),
            message: "Zielpfad besitzt kein Elternverzeichnis".to_string(),
        })?;

    if !parent.exists() {
        fs::create_dir_all(parent)?;
    }

    let mut temp_file = tempfile::Builder::new()
        .prefix(".mn_tmp_")
        .tempfile_in(parent)?;

    temp_file.write_all(content)?;
    temp_file.as_file().sync_all()?;

    temp_file
        .persist(dest_path)
        .map_err(|e| CoreError::Io(e.error))?;
    Ok(())
}

/// Schreibt einen String als atomare Textdatei
pub fn write_atomic_str(dest_path: &Path, text: &str) -> CoreResult<()> {
    write_atomic(dest_path, text.as_bytes())
}

/// Liest eine Datei sicher als UTF-8 String
pub fn read_to_string(path: &Path) -> CoreResult<String> {
    fs::read_to_string(path).map_err(CoreError::Io)
}
