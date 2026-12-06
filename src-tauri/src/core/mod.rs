pub mod atlas;
pub mod backup;
pub mod beta;
pub mod cache;
pub mod compile;
pub mod dictionary;
pub mod error;
pub mod fonts;
pub mod history;
pub mod importers;
pub mod io;
pub mod lektorat;
pub mod models;
pub mod project_container;

#[cfg(test)]
mod tests;

pub use backup::BackupManager;
pub use cache::{IndexDb, SearchResult};
pub use compile::CompileEngine;
pub use error::{CoreError, CoreResult};
pub use importers::ScrivenerImporter;
pub use io::ProjectIo;
pub use models::*;
