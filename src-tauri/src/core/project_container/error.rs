use std::io;
use thiserror::Error;

#[derive(Error, Debug)]
pub enum ContainerError {
    #[error("Ungültige Dateisignatur (erwartet: MIRANOVEL)")]
    InvalidMagic,

    #[error("Dateiformatversion {0} wird nicht unterstützt")]
    UnsupportedFormatVersion(u16),

    #[error("Containerversion {0} wird nicht unterstützt")]
    UnsupportedContainerVersion(u16),

    #[error("Ungültige Header-Prüfsumme (CRC32-Fehler)")]
    InvalidHeaderCrc,

    #[error("Ungültiger Payload-Bereich (Offset: {offset}, Länge: {length})")]
    PayloadOutOfBounds { offset: u64, length: u64 },

    #[error("Container-I/O-Fehler: {0}")]
    Io(#[from] io::Error),

    #[error("ZIP-Fehler: {0}")]
    Zip(#[from] zip::result::ZipError),

    #[error("Beschädigter Container-Payload: {0}")]
    CorruptedPayload(String),

    #[error("Zip-Slip-Sicherheitsverletzung erkannt: {0}")]
    ZipSlipDetected(String),

    #[error("Ressourcenlimit überschritten: {0}")]
    ResourceLimitExceeded(String),

    #[error("Sicherheitsfehler: {0}")]
    Security(String),
}

pub type ContainerResult<T> = Result<T, ContainerError>;
