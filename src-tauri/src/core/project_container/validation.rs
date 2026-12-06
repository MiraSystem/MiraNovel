use super::error::{ContainerError, ContainerResult};
use std::path::{Component, Path, PathBuf};

#[derive(Debug, Clone, PartialEq)]
pub struct ContainerLimits {
    pub max_file_count: usize,
    pub max_single_file_size: u64,
    pub max_total_uncompressed_size: u64,
    pub max_compression_ratio: f64,
}

impl Default for ContainerLimits {
    fn default() -> Self {
        Self {
            max_file_count: 10_000,
            max_single_file_size: 100 * 1024 * 1024, // 100 MB max Einzeldatei
            max_total_uncompressed_size: 1024 * 1024 * 1024, // 1 GB max Gesamtgröße
            max_compression_ratio: 100.0,            // Zip-Bomb-Schutzfaktor
        }
    }
}

/// Prüft und säubert relative Pfade innerhalb des Projekt-Containers.
///
/// Verhindert strikt Zip-Slip-Angriffe (Path-Traversal via `..`, absolute Pfade,
/// Laufwerksbuchstaben oder Windows Alternate Data Streams).
pub fn sanitize_entry_path(entry_name: &str, target_dir: &Path) -> ContainerResult<PathBuf> {
    if entry_name.is_empty() || entry_name.contains('\0') {
        return Err(ContainerError::ZipSlipDetected(
            "Ungültiger oder leerer Pfadname".into(),
        ));
    }

    if entry_name.starts_with('/') || entry_name.starts_with('\\') {
        return Err(ContainerError::ZipSlipDetected(format!(
            "Absoluter Pfad im Container unzulässig: {entry_name}"
        )));
    }

    let rel_path = Path::new(entry_name);
    for component in rel_path.components() {
        match component {
            Component::Normal(c) => {
                let s = c.to_string_lossy();
                if s.contains(':') || s == ".." || s == "." {
                    return Err(ContainerError::ZipSlipDetected(format!(
                        "Gefährliche Pfadkomponente '{s}' in {entry_name}"
                    )));
                }
            }
            _ => {
                return Err(ContainerError::ZipSlipDetected(format!(
                    "Nicht-normale Pfadkomponente in {entry_name}"
                )));
            }
        }
    }

    let target_path = target_dir.join(rel_path);
    Ok(target_path)
}

/// Prüft ein einzelnes ZIP-Archiv-Element gegen definierte Ressourcenlimits und Symlink-Regeln.
pub fn validate_entry_limits(
    name: &str,
    uncompressed_size: u64,
    compressed_size: u64,
    unix_mode: Option<u32>,
    limits: &ContainerLimits,
) -> ContainerResult<()> {
    // 1. Symlink-Schutz (Unix S_IFLNK = 0o120000)
    if let Some(mode) = unix_mode
        && (mode & 0o170000) == 0o120000
    {
        return Err(ContainerError::ZipSlipDetected(format!(
            "Symbolischer Link '{name}' ist im Container nicht zulässig"
        )));
    }

    // 2. Einzeldateigröße prüfen
    if uncompressed_size > limits.max_single_file_size {
        return Err(ContainerError::ResourceLimitExceeded(format!(
            "Datei '{name}' überschreitet das Limit von {} Bytes (Größe: {} Bytes)",
            limits.max_single_file_size, uncompressed_size
        )));
    }

    // 3. Zip-Bomb-Kompressionsrate prüfen (nur ab 64 KB dekomprimiert relevant)
    if uncompressed_size > 65536 && compressed_size > 0 {
        let ratio = uncompressed_size as f64 / compressed_size as f64;
        if ratio > limits.max_compression_ratio {
            return Err(ContainerError::ResourceLimitExceeded(format!(
                "Verdacht auf Zip-Bombe bei '{name}': Kompressionsrate {ratio:.1}x überschreitet Limit ({:.1}x)",
                limits.max_compression_ratio
            )));
        }
    }

    Ok(())
}

/// Validiert, dass alle für ein valides MiraNovel-Projekt erforderlichen Kern-Dateien vorhanden sind.
pub fn validate_required_project_structure(file_list: &[String]) -> ContainerResult<()> {
    const REQUIRED_FILES: &[&str] = &["manifest.json", "project.json", "binder.json"];

    for &required in REQUIRED_FILES {
        let found = file_list.iter().any(|entry| {
            let normalized = entry.trim_matches('/').replace('\\', "/");
            normalized == required
        });
        if !found {
            return Err(ContainerError::CorruptedPayload(format!(
                "Pflichtdatei '{required}' fehlt im Projektcontainer"
            )));
        }
    }

    Ok(())
}
