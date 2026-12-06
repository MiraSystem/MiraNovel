use crate::core::error::{CoreError, CoreResult};
use crate::core::io::atomic::{read_to_string, write_atomic_str};
use crate::core::models::CodexEntry;
use std::fs;
use std::path::Path;

pub struct CodexIo;

impl CodexIo {
    pub fn save_entry(project_dir: &Path, entry: &CodexEntry) -> CoreResult<()> {
        let codex_dir = project_dir.join("codex");
        if !codex_dir.exists() {
            fs::create_dir_all(&codex_dir)?;
        }

        let content = entry.serialize()?;
        let path = codex_dir.join(format!("{}.md", entry.frontmatter.id));
        write_atomic_str(&path, &content)
    }

    pub fn load_entry(project_dir: &Path, id: &str) -> CoreResult<CodexEntry> {
        let path = project_dir.join("codex").join(format!("{}.md", id));
        if !path.exists() {
            return Err(CoreError::DocumentNotFound(format!("Codex: {}", id)));
        }

        let raw = read_to_string(&path)?;
        CodexEntry::parse(&raw).ok_or_else(|| CoreError::InvalidProject {
            path: path.display().to_string(),
            message: "Ungültiges Codex-Dateiformat".into(),
        })
    }

    pub fn list_entries(project_dir: &Path) -> CoreResult<Vec<CodexEntry>> {
        let codex_dir = project_dir.join("codex");
        if !codex_dir.exists() {
            return Ok(Vec::new());
        }

        let mut entries = Vec::new();
        for entry in fs::read_dir(codex_dir)? {
            let entry = entry?;
            let path = entry.path();
            if !path.extension().is_some_and(|ext| ext == "md") {
                continue;
            }
            if let Ok(raw) = read_to_string(&path)
                && let Some(parsed) = CodexEntry::parse(&raw)
            {
                entries.push(parsed);
            }
        }

        entries.sort_by(|a, b| a.frontmatter.name.cmp(&b.frontmatter.name));
        Ok(entries)
    }

    pub fn delete_entry(project_dir: &Path, id: &str) -> CoreResult<()> {
        let path = project_dir.join("codex").join(format!("{}.md", id));
        if path.exists() {
            fs::remove_file(path)?;
        }
        Ok(())
    }
}
