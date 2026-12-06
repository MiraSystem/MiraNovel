use serde::{Deserialize, Serialize};
use std::fmt;

/// Standardisierte Fehlercodes für das Lektorat Pro Modul.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum LektoratErrorCode {
    #[serde(rename = "ENGINE_NOT_INSTALLED")]
    EngineNotInstalled,
    #[serde(rename = "ENGINE_UNAVAILABLE")]
    EngineUnavailable,
    #[serde(rename = "ENGINE_TIMEOUT")]
    EngineTimeout,
    #[serde(rename = "LANGUAGE_NOT_SUPPORTED")]
    LanguageNotSupported,
    #[serde(rename = "PACK_INCOMPLETE")]
    PackIncomplete,
    #[serde(rename = "PACKAGE_SIGNATURE_INVALID")]
    PackageSignatureInvalid,
    #[serde(rename = "REQUEST_CANCELLED")]
    RequestCancelled,
    #[serde(rename = "INTERNAL")]
    Internal,
}

impl LektoratErrorCode {
    pub fn as_str(&self) -> &'static str {
        match self {
            Self::EngineNotInstalled => "ENGINE_NOT_INSTALLED",
            Self::EngineUnavailable => "ENGINE_UNAVAILABLE",
            Self::EngineTimeout => "ENGINE_TIMEOUT",
            Self::LanguageNotSupported => "LANGUAGE_NOT_SUPPORTED",
            Self::PackIncomplete => "PACK_INCOMPLETE",
            Self::PackageSignatureInvalid => "PACKAGE_SIGNATURE_INVALID",
            Self::RequestCancelled => "REQUEST_CANCELLED",
            Self::Internal => "INTERNAL",
        }
    }
}

/// Standardisiertes Fehlerobjekt { code, message } gemäß Abschnitt 5 des Lektorat-Plans.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LektoratError {
    pub code: String,
    pub message: String,
}

impl LektoratError {
    pub fn new(code: LektoratErrorCode, message: impl Into<String>) -> Self {
        Self {
            code: code.as_str().to_string(),
            message: message.into(),
        }
    }

    pub fn engine_not_installed(engine: &str) -> Self {
        Self::new(
            LektoratErrorCode::EngineNotInstalled,
            format!("Die Engine '{}' ist nicht installiert.", engine),
        )
    }

    pub fn internal(msg: impl Into<String>) -> Self {
        Self::new(LektoratErrorCode::Internal, msg)
    }

    /// Fehlercode `REQUEST_CANCELLED`, wenn eine Analyse abgebrochen wurde.
    pub fn request_cancelled(request_id: &str) -> Self {
        Self::new(
            LektoratErrorCode::RequestCancelled,
            format!("Die Analyse '{}' wurde abgebrochen.", request_id),
        )
    }
}

impl fmt::Display for LektoratError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(f, "{}: {}", self.code, self.message)
    }
}

impl std::error::Error for LektoratError {}
