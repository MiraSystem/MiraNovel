use crate::core::error::{CoreError, CoreResult};
use crate::core::io::atomic::{read_to_string, write_atomic_str};
use crate::core::models::{
    Binder, CURRENT_FORMAT_VERSION, DocumentFrontmatter, DocumentMeta, ParsedMiraMark, Project,
};
use chrono::Utc;
use std::fs;
use std::path::{Path, PathBuf};

pub struct ProjectIo;

impl ProjectIo {
    /// Erstellt ein neues Projekt in einem bereits vorhandenen Ordner.
    /// Der Ordner muss leer sein. Für die Container-Erstellung genutzt.
    pub fn create_project_in_existing_dir(
        project_dir: &Path,
        title: &str,
        author: Option<String>,
    ) -> CoreResult<()> {
        fs::create_dir_all(project_dir.join("docs"))?;
        fs::create_dir_all(project_dir.join("codex"))?;
        fs::create_dir_all(project_dir.join("research"))?;
        fs::create_dir_all(project_dir.join("snapshots"))?;
        fs::create_dir_all(project_dir.join("compile"))?;
        fs::create_dir_all(project_dir.join("history"))?;
        fs::create_dir_all(project_dir.join(".cache"))?;

        Self::init_project_files(project_dir, title, author)
    }

    pub fn create_project(
        parent_dir: &Path,
        title: &str,
        author: Option<String>,
    ) -> CoreResult<PathBuf> {
        let clean_name = title
            .trim()
            .replace(['\\', '/', ':', '*', '?', '"', '<', '>', '|'], "_");
        let project_dir = parent_dir.join(format!("{}.miranovel", clean_name));

        if project_dir.exists() {
            return Err(CoreError::InvalidProject {
                path: project_dir.display().to_string(),
                message: "Ein Projekt mit diesem Namen existiert an diesem Ort bereits".into(),
            });
        }

        fs::create_dir_all(project_dir.join("docs"))?;
        fs::create_dir_all(project_dir.join("codex"))?;
        fs::create_dir_all(project_dir.join("research"))?;
        fs::create_dir_all(project_dir.join("snapshots"))?;
        fs::create_dir_all(project_dir.join("compile"))?;
        fs::create_dir_all(project_dir.join("history"))?;
        fs::create_dir_all(project_dir.join(".cache"))?;

        Self::init_project_files(&project_dir, title, author)?;
        Ok(project_dir)
    }

    fn init_project_files(
        project_dir: &Path,
        title: &str,
        author: Option<String>,
    ) -> CoreResult<()> {
        let project = Project::new(title, author);
        let binder = Binder::new_default_manuscript();

        Self::save_project_config(project_dir, &project)?;
        Self::save_binder(project_dir, &binder)?;

        // Leerer Atlas ohne Beispieldaten. Vorhandene Dateien werden nicht
        // überschrieben.
        crate::core::atlas::AtlasRepository::ensure(project_dir)?;

        // Alle initialen Textdokumente leer initialisieren
        for text_node in binder
            .nodes
            .iter()
            .filter(|n| n.node_type == crate::core::models::NodeType::Text)
        {
            let frontmatter = DocumentFrontmatter {
                id: text_node.id.clone(),
                language: project.settings.default_language.clone(),
                updated_at: Utc::now(),
                word_count: 0,
                char_count: 0,
            };
            let parsed = ParsedMiraMark {
                frontmatter,
                body: String::new(),
            };
            Self::save_miramark(project_dir, &text_node.id, &parsed)?;

            let meta = DocumentMeta::new(text_node.id.clone());
            Self::save_document_meta(project_dir, &text_node.id, &meta)?;
        }

        Ok(())
    }

    pub fn open_project(project_dir: &Path) -> CoreResult<(Project, Binder)> {
        // Falls eine Datei project.json oder binder.json gewählt wurde, den übergeordneten Projektordner nehmen
        let actual_dir = if project_dir.is_file() {
            match project_dir.file_name().and_then(|n| n.to_str()) {
                Some("project.json") | Some("binder.json") => {
                    project_dir.parent().unwrap_or(project_dir)
                }
                _ => project_dir,
            }
        } else if project_dir.is_dir() && !project_dir.join("project.json").exists() {
            // Falls ein Unterverzeichnis (z. B. docs/ oder codex/) gewählt wurde
            match project_dir.parent() {
                Some(parent) if parent.join("project.json").exists() => parent,
                _ => project_dir,
            }
        } else {
            project_dir
        };

        let project_file = actual_dir.join("project.json");
        let binder_file = actual_dir.join("binder.json");

        if !project_file.exists() || !binder_file.exists() {
            return Err(CoreError::InvalidProject {
                path: project_dir.display().to_string(),
                message: "Wichtige Projektdateien (project.json oder binder.json) fehlen".into(),
            });
        }

        let project_content = read_to_string(&project_file)?;
        let project: Project = serde_json::from_str(&project_content)?;

        if project.format_version > CURRENT_FORMAT_VERSION {
            return Err(CoreError::UnsupportedVersion {
                found: project.format_version,
                supported: CURRENT_FORMAT_VERSION,
            });
        }

        let binder_content = read_to_string(&binder_file)?;
        let binder: Binder = serde_json::from_str(&binder_content)?;

        Ok((project, binder))
    }

    pub fn save_project_config(project_dir: &Path, project: &Project) -> CoreResult<()> {
        let content = serde_json::to_string_pretty(project)?;
        write_atomic_str(&project_dir.join("project.json"), &content)
    }

    pub fn save_binder(project_dir: &Path, binder: &Binder) -> CoreResult<()> {
        let content = serde_json::to_string_pretty(binder)?;
        write_atomic_str(&project_dir.join("binder.json"), &content)
    }

    pub fn save_miramark(
        project_dir: &Path,
        node_id: &str,
        parsed: &ParsedMiraMark,
    ) -> CoreResult<()> {
        let content = parsed.serialize()?;
        let docs_dir = project_dir.join("docs");
        if !docs_dir.exists() {
            fs::create_dir_all(&docs_dir)?;
        }
        let doc_path = docs_dir.join(format!("{}.md", node_id));
        write_atomic_str(&doc_path, &content)
    }

    pub fn load_miramark(project_dir: &Path, node_id: &str) -> CoreResult<ParsedMiraMark> {
        let doc_path = project_dir.join("docs").join(format!("{}.md", node_id));
        if !doc_path.exists() {
            return Err(CoreError::DocumentNotFound(node_id.to_string()));
        }
        let raw = read_to_string(&doc_path)?;
        ParsedMiraMark::parse(&raw).ok_or_else(|| CoreError::InvalidProject {
            path: doc_path.display().to_string(),
            message: "MiraMark-Dokument besitzt kein gültiges Frontmatter".into(),
        })
    }

    /// Liest nur das Frontmatter eines Dokuments, ohne den gesamten Body parsen zu müssen
    pub fn read_frontmatter(project_dir: &Path, node_id: &str) -> CoreResult<DocumentFrontmatter> {
        let doc_path = project_dir.join("docs").join(format!("{}.md", node_id));
        if !doc_path.exists() {
            return Err(CoreError::DocumentNotFound(node_id.to_string()));
        }
        let raw = read_to_string(&doc_path)?;
        // Frontmatter befindet sich zwischen den ersten beiden "---" Markern
        if let Some(fm) = ParsedMiraMark::parse_frontmatter(&raw) {
            Ok(fm)
        } else {
            Err(CoreError::InvalidProject {
                path: doc_path.display().to_string(),
                message: "Kein gültiges Frontmatter im Dokument gefunden".into(),
            })
        }
    }

    pub fn save_document_meta(
        project_dir: &Path,
        node_id: &str,
        meta: &DocumentMeta,
    ) -> CoreResult<()> {
        let content = serde_json::to_string_pretty(meta)?;
        let docs_dir = project_dir.join("docs");
        if !docs_dir.exists() {
            fs::create_dir_all(&docs_dir)?;
        }
        let path = docs_dir.join(format!("{}.meta.json", node_id));
        write_atomic_str(&path, &content)
    }

    pub fn load_document_meta(
        project_dir: &Path,
        node_id: &str,
    ) -> CoreResult<Option<DocumentMeta>> {
        let path = project_dir
            .join("docs")
            .join(format!("{}.meta.json", node_id));
        if !path.exists() {
            return Ok(None);
        }
        let raw = read_to_string(&path)?;
        let meta: DocumentMeta = serde_json::from_str(&raw)?;
        Ok(Some(meta))
    }
}
