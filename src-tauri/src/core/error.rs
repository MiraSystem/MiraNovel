use std::io;
use thiserror::Error;

#[derive(Error, Debug)]
pub enum CoreError {
    #[error("I/O-Fehler: {0}")]
    Io(#[from] io::Error),

    #[error("JSON-Serialisierungsfehler: {0}")]
    Json(#[from] serde_json::Error),

    #[error("YAML-Serialisierungsfehler: {0}")]
    Yaml(#[from] serde_yaml::Error),

    #[error("SQLite-Fehler: {0}")]
    Sqlite(#[from] rusqlite::Error),

    #[error("ZIP-Fehler: {0}")]
    Zip(#[from] zip::result::ZipError),

    #[error("Ungültiges Projektformat in {path}: {message}")]
    InvalidProject { path: String, message: String },

    #[error("Projektversion {found} wird nicht unterstützt (maximal: {supported})")]
    UnsupportedVersion { found: u32, supported: u32 },

    #[error("Dokument nicht gefunden: {0}")]
    DocumentNotFound(String),

    #[error("Knoten nicht gefunden: {0}")]
    NodeNotFound(String),

    #[error("Export-Fehler: {0}")]
    Export(String),

    #[error("Backup-Fehler: {0}")]
    Backup(String),

    #[error("Container-Fehler: {0}")]
    Container(#[from] crate::core::project_container::error::ContainerError),
}

pub type CoreResult<T> = Result<T, CoreError>;
