use super::binder::BinderBuilder;
use super::content::{ContentReader, ContentResult};
use super::manifest::ManifestParser;
use super::metadata::MetadataReader;
use super::validation::ImportValidator;
use crate::core::error::CoreResult;
use crate::core::io::ProjectIo;
use crate::core::models::{DocumentFrontmatter, NodeType, ParsedMiraMark, Project};
use chrono::Utc;
use std::fs;
use std::path::{Path, PathBuf};

pub struct ScrivenerImporter;

impl ScrivenerImporter {
    pub fn import(scriv_path: &Path, target_parent_dir: &Path) -> CoreResult<PathBuf> {
        let manifest_path = ImportValidator::validate_scrivener_package(scriv_path)?;

        let project_name = scriv_path
            .file_stem()
            .and_then(|s| s.to_str())
            .unwrap_or("ImportedScrivener");

        let final_target_dir =
            ImportValidator::find_available_target_dir(target_parent_dir, project_name);

        let stage_parent = target_parent_dir;
        let staging_temp = tempfile::Builder::new()
            .prefix(".scriv_stage_")
            .tempdir_in(stage_parent)
            .or_else(|_| tempfile::tempdir())?;
        let stage_dir = staging_temp.path();

        Self::init_project_folders(stage_dir)?;

        let raw_items = ManifestParser::parse_manifest(&manifest_path)?;
        let (binder, id_map) = BinderBuilder::build(&raw_items);
        let project = Project::new(project_name, None);

        for item in &raw_items {
            let ulid = match id_map.get(&item.scriv_id) {
                Some(id) => id.clone(),
                None => continue,
            };

            let node = binder.nodes.iter().find(|n| n.id == ulid);
            let is_text = node.map(|n| n.node_type == NodeType::Text).unwrap_or(false);

            if is_text {
                let content_str =
                    match ContentReader::read_document_content(scriv_path, &item.scriv_id) {
                        ContentResult::Found(text) => text,
                        ContentResult::Empty | ContentResult::NotFound => String::new(),
                    };

                let words = content_str.split_whitespace().count();
                let chars = content_str.chars().count();

                let frontmatter = DocumentFrontmatter {
                    id: ulid.clone(),
                    language: project.settings.default_language.clone(),
                    updated_at: Utc::now(),
                    word_count: words,
                    char_count: chars,
                };

                let parsed = ParsedMiraMark {
                    frontmatter,
                    body: content_str,
                };
                ProjectIo::save_miramark(stage_dir, &ulid, &parsed)?;

                let meta = MetadataReader::build_document_meta(scriv_path, item, &ulid);
                ProjectIo::save_document_meta(stage_dir, &ulid, &meta)?;
            }
        }

        ProjectIo::save_project_config(stage_dir, &project)?;
        ProjectIo::save_binder(stage_dir, &binder)?;

        ImportValidator::verify_imported_project(stage_dir)?;

        Self::finalize_staging(staging_temp, &final_target_dir)?;

        Ok(final_target_dir)
    }

    fn init_project_folders(dir: &Path) -> CoreResult<()> {
        fs::create_dir_all(dir.join("docs"))?;
        fs::create_dir_all(dir.join("codex"))?;
        fs::create_dir_all(dir.join("research"))?;
        fs::create_dir_all(dir.join("snapshots"))?;
        fs::create_dir_all(dir.join("compile"))?;
        fs::create_dir_all(dir.join("history"))?;
        fs::create_dir_all(dir.join(".cache"))?;
        Ok(())
    }

    fn finalize_staging(temp: tempfile::TempDir, final_target_dir: &Path) -> CoreResult<()> {
        let stage_path = temp.path();
        if let Err(_rename_err) = fs::rename(stage_path, final_target_dir) {
            // Fallback für dateisystemübergreifende Verschiebung
            Self::copy_dir_all(stage_path, final_target_dir)?;
        } else {
            // TempDir verwerfen ohne Verzeichnis zu löschen, da es umbenannt wurde
            let _ = temp.keep();
        }
        Ok(())
    }

    fn copy_dir_all(src: &Path, dst: &Path) -> CoreResult<()> {
        fs::create_dir_all(dst)?;
        for entry in fs::read_dir(src)? {
            let entry = entry?;
            let ft = entry.file_type()?;
            let target_path = dst.join(entry.file_name());
            if ft.is_dir() {
                Self::copy_dir_all(&entry.path(), &target_path)?;
            } else {
                fs::copy(entry.path(), target_path)?;
            }
        }
        Ok(())
    }
}
