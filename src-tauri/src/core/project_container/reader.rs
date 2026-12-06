use super::error::{ContainerError, ContainerResult};
use super::header::ContainerHeader;
use super::manifest::ContainerManifest;
use super::payload::PayloadReader;
use super::validation::{
    ContainerLimits, sanitize_entry_path, validate_entry_limits,
    validate_required_project_structure,
};
use std::fs::{self, File};
use std::io::{Read, Seek};
use std::path::Path;
use zip::ZipArchive;

pub struct ContainerReader;

impl ContainerReader {
    /// Liest den Header und das Manifest eines Containers, ohne den gesamten Payload zu entpacken.
    pub fn read_manifest<R: Read + Seek>(
        reader: &mut R,
    ) -> ContainerResult<(ContainerHeader, ContainerManifest)> {
        let header = ContainerHeader::read_from(reader)?;
        header.validate()?;

        let payload_reader =
            PayloadReader::new(reader, header.payload_offset, header.payload_length)?;
        let mut archive = ZipArchive::new(payload_reader).map_err(|e| {
            ContainerError::CorruptedPayload(format!("Ungültiger ZIP-Payload: {e}"))
        })?;

        let mut manifest_entry = archive.by_name("manifest.json").map_err(|_| {
            ContainerError::CorruptedPayload("manifest.json fehlt im Container".into())
        })?;

        let mut manifest_bytes = Vec::new();
        manifest_entry.read_to_end(&mut manifest_bytes)?;

        let manifest = ContainerManifest::from_json_slice(&manifest_bytes).map_err(|e| {
            ContainerError::CorruptedPayload(format!("manifest.json beschädigt: {e}"))
        })?;

        Ok((header, manifest))
    }

    /// Entpackt den gesamten Containerinhalt sicher in das angegebene Zielverzeichnis.
    pub fn extract_to_dir<R: Read + Seek>(
        reader: &mut R,
        target_dir: &Path,
        limits: &ContainerLimits,
    ) -> ContainerResult<ContainerManifest> {
        let header = ContainerHeader::read_from(reader)?;
        header.validate()?;

        let payload_reader =
            PayloadReader::new(reader, header.payload_offset, header.payload_length)?;
        let mut archive = ZipArchive::new(payload_reader).map_err(|e| {
            ContainerError::CorruptedPayload(format!("Ungültiger ZIP-Payload: {e}"))
        })?;

        if archive.len() > limits.max_file_count {
            return Err(ContainerError::ResourceLimitExceeded(format!(
                "Anzahl der Dateien ({}) überschreitet Limit ({})",
                archive.len(),
                limits.max_file_count
            )));
        }

        // 1. Vollständigkeitsprüfung der Pflichtdateien vor dem Extrahieren
        let file_names: Vec<String> = archive.file_names().map(|s| s.to_string()).collect();
        validate_required_project_structure(&file_names)?;

        // 2. Extraktion mit Zip-Slip- und Ressourcen-Validierung
        let mut total_uncompressed: u64 = 0;
        fs::create_dir_all(target_dir)?;

        for i in 0..archive.len() {
            let mut file = archive.by_index(i).map_err(|e| {
                ContainerError::CorruptedPayload(format!("Fehler beim Lesen von Eintrag {i}: {e}"))
            })?;

            let name = file.name().to_string();
            let uncompressed_size = file.size();
            let compressed_size = file.compressed_size();
            let unix_mode = file.unix_mode();

            validate_entry_limits(&name, uncompressed_size, compressed_size, unix_mode, limits)?;

            total_uncompressed += uncompressed_size;
            if total_uncompressed > limits.max_total_uncompressed_size {
                return Err(ContainerError::ResourceLimitExceeded(format!(
                    "Gesamtgröße der entpackten Daten überschreitet Limit von {} Bytes",
                    limits.max_total_uncompressed_size
                )));
            }

            let dest_path = sanitize_entry_path(&name, target_dir)?;

            if file.is_dir() {
                fs::create_dir_all(&dest_path)?;
            } else {
                if let Some(parent) = dest_path.parent() {
                    fs::create_dir_all(parent)?;
                }
                let mut outfile = File::create(&dest_path)?;
                std::io::copy(&mut file, &mut outfile)?;
            }
        }

        // 3. Manifest aus dem Zielverzeichnis laden
        let manifest_path = target_dir.join("manifest.json");
        let manifest_bytes = fs::read(&manifest_path)?;
        let manifest = ContainerManifest::from_json_slice(&manifest_bytes).map_err(|e| {
            ContainerError::CorruptedPayload(format!("manifest.json beschädigt: {e}"))
        })?;

        Ok(manifest)
    }

    /// Inspiziert eine .miranovel-Datei auf der Festplatte.
    pub fn inspect_file(file_path: &Path) -> ContainerResult<(ContainerHeader, ContainerManifest)> {
        let mut file = File::open(file_path)?;
        Self::read_manifest(&mut file)
    }

    /// Entpackt eine .miranovel-Datei mit Standardlimits.
    pub fn unpack_file(file_path: &Path, target_dir: &Path) -> ContainerResult<ContainerManifest> {
        let mut file = File::open(file_path)?;
        let limits = ContainerLimits::default();
        Self::extract_to_dir(&mut file, target_dir, &limits)
    }
}
