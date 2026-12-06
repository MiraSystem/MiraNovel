pub mod error;
pub mod header;
pub mod manifest;
pub mod migration;
pub mod payload;
pub mod reader;
pub mod recovery;
pub mod session;
pub mod validation;
pub mod writer;

#[cfg(test)]
mod io_tests;
#[cfg(test)]
mod recovery_tests;
#[cfg(test)]
mod roundtrip_tests;
#[cfg(test)]
mod session_tests;
#[cfg(test)]
mod tests;

pub use error::{ContainerError, ContainerResult};
pub use header::{
    CONTAINER_TYPE_PROJECT, CURRENT_CONTAINER_VERSION, CURRENT_FORMAT_VERSION, ContainerHeader,
    FLAG_COMPRESSED, FLAG_ENCRYPTED, HEADER_SIZE, MAGIC_BYTES, compute_crc32,
};
pub use manifest::{CURRENT_MANIFEST_VERSION, ContainerManifest, MANIFEST_FILE_NAME};
pub use migration::{FormatDetector, ProjectFormat, ProjectMigrator};
pub use payload::PayloadReader;
pub use reader::ContainerReader;
pub use recovery::{RecoverableSession, RecoveryManager};
pub use session::{ProjectSession, SESSION_STATE_FILE, SessionManager};
pub use validation::{
    ContainerLimits, sanitize_entry_path, validate_entry_limits,
    validate_required_project_structure,
};
pub use writer::ContainerWriter;
