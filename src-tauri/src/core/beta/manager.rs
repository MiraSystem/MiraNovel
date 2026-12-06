use crate::core::ProjectIo;
use crate::core::compile::CompileEngine;
use crate::core::compile::models::{CompileOptions, TargetFormat};
use crate::core::compile::pipeline::CompilePipeline;
use crate::core::error::{CoreError, CoreResult};
use crate::core::io::atomic::{read_to_string, write_atomic_str};
use chrono::Utc;
use serde::{Deserialize, Serialize};
use std::fs::{self, File};
use std::io::{BufRead, BufReader, Write};
use std::path::Path;
use zip::ZipWriter;
use zip::write::SimpleFileOptions;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BetaManifest {
    pub schema: String, // "miranovel-beta-package/1"
    pub project_id: String,
    pub title: String,
    pub author: Option<String>,
    pub exported_at: String,
    pub format: String, // "epub3" | "docx_normseite"
    pub manuscript_file: String,
    pub chapters: Vec<BetaChapter>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BetaChapter {
    pub node_id: String,
    pub title: String,
    pub order: usize,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BetaFeedbackBatch {
    pub schema: String, // "miranovel-beta-feedback/1"
    pub imported_at: String,
    pub source_file: String,
    pub reader: Option<String>,
    pub entries: Vec<BetaFeedbackEntry>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BetaFeedbackEntry {
    pub node_id: String,
    pub chapter_title: String,
    pub text: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BetaExportResult {
    pub output_path: String,
    pub chapters: usize,
    pub words: usize,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BetaImportReport {
    pub imported_entries: usize,
    pub skipped_unknown: usize,
    pub batch_file: String,
}

pub fn export_beta_package_internal(
    project_dir: &Path,
    mut options: CompileOptions,
    output_file: &Path,
    reader_name: Option<String>,
) -> CoreResult<BetaExportResult> {
    if options.format != TargetFormat::Epub3 && options.format != TargetFormat::DocxNormseite {
        return Err(CoreError::InvalidProject {
            path: project_dir.display().to_string(),
            message: "Für Beta-Pakete bitte EPUB oder DOCX wählen.".into(),
        });
    }

    let (project, binder) = ProjectIo::open_project(project_dir)?;
    let contents = CompileEngine::load_all_contents(project_dir, &binder.nodes)?;
    options.ensure_layouts();
    let sections = CompilePipeline::build_sections(&binder.nodes, &contents, &options);
    let (total_words, _) = CompilePipeline::calculate_stats(&sections);

    let parent = output_file.parent().unwrap_or(Path::new("."));
    fs::create_dir_all(parent)?;

    let is_epub = options.format == TargetFormat::Epub3;
    let manuscript_filename = if is_epub {
        "manuskript.epub"
    } else {
        "manuskript.docx"
    };

    let temp_manuscript = tempfile::Builder::new()
        .prefix(".mn_beta_ms_")
        .suffix(if is_epub { ".epub" } else { ".docx" })
        .tempfile_in(parent)?;

    CompileEngine::compile(project_dir, &options, temp_manuscript.path())?;

    // Kapitel extrahieren
    let mut beta_chapters = Vec::new();
    let mut feedback_template = format!(
        "# Beta-Feedback – {}\n\nLeser: {}\nDatum: {}\n\nBitte schreibe deine Anmerkungen direkt unter die jeweilige Kapitelüberschrift.\nDie Kennung in eckigen Klammern nicht ändern.\n\n",
        project.title,
        reader_name.as_deref().unwrap_or("____________________"),
        Utc::now().format("%Y-%m-%d")
    );

    let mut chapter_order = 0usize;
    for section in &sections {
        chapter_order += 1;
        let chapter_title = if section.title.trim().is_empty() {
            format!("Abschnitt {}", chapter_order)
        } else {
            section.title.clone()
        };
        beta_chapters.push(BetaChapter {
            node_id: section.id.clone(),
            title: chapter_title.clone(),
            order: chapter_order,
        });

        feedback_template.push_str(&format!("## [{}] {}\n\n\n\n", section.id, chapter_title));
    }

    let manifest = BetaManifest {
        schema: "miranovel-beta-package/1".to_string(),
        project_id: project.id.clone(),
        title: project.title.clone(),
        author: project.author.clone(),
        exported_at: Utc::now().to_rfc3339(),
        format: if is_epub {
            "epub3".to_string()
        } else {
            "docx_normseite".to_string()
        },
        manuscript_file: manuscript_filename.to_string(),
        chapters: beta_chapters.clone(),
    };
    let manifest_json = serde_json::to_string_pretty(&manifest)?;

    let readme = format!(
        "LIESMICH – Beta-Leser-Paket\n===========================\nProjekt: {}\nAutor: {}\n\nVielen Dank, dass du dieses Manuskript liest!\n\nAnleitung:\n1. Öffne '{}' in deiner gewohnten Lese-Software (z. B. Apple Books, Tolino, Calibre oder Word).\n2. Öffne 'feedback.md' in einem Texteditor deiner Wahl.\n3. Schreibe dein Feedback direkt unter das jeweilige Kapitel.\n4. Sende nach dem Lesen die Datei 'feedback.md' an den Autor zurück.\n\nBitte teile keine Auszüge oder Spoiler ohne Erlaubnis mit Dritten.",
        project.title,
        project.author.as_deref().unwrap_or("Unbekannt"),
        manuscript_filename
    );

    // Atomar als ZIP schreiben
    let temp_zip = tempfile::Builder::new()
        .prefix(".mn_beta_zip_")
        .tempfile_in(parent)?;

    {
        let file = File::create(temp_zip.path())?;
        let mut zip = ZipWriter::new(file);
        let zip_options = SimpleFileOptions::default()
            .compression_method(zip::CompressionMethod::Deflated)
            .unix_permissions(0o644);

        // 1. Manuskript
        zip.start_file(manuscript_filename, zip_options)?;
        let ms_bytes = fs::read(temp_manuscript.path())?;
        zip.write_all(&ms_bytes)?;

        // 2. LIESMICH.txt
        zip.start_file("LIESMICH.txt", zip_options)?;
        zip.write_all(readme.as_bytes())?;

        // 3. feedback.md
        zip.start_file("feedback.md", zip_options)?;
        zip.write_all(feedback_template.as_bytes())?;

        // 4. beta-manifest.json
        zip.start_file("beta-manifest.json", zip_options)?;
        zip.write_all(manifest_json.as_bytes())?;

        zip.finish()?;
    }

    temp_zip
        .persist(output_file)
        .map_err(|e| CoreError::Io(std::io::Error::other(e.to_string())))?;

    Ok(BetaExportResult {
        output_path: output_file.display().to_string(),
        chapters: beta_chapters.len(),
        words: total_words,
    })
}

pub fn import_beta_feedback_internal(
    project_dir: &Path,
    feedback_path: &Path,
) -> CoreResult<BetaImportReport> {
    if !feedback_path.exists() {
        return Err(CoreError::DocumentNotFound(
            feedback_path.display().to_string(),
        ));
    }

    let meta = fs::metadata(feedback_path)?;
    if meta.len() > 5 * 1024 * 1024 {
        return Err(CoreError::InvalidProject {
            path: feedback_path.display().to_string(),
            message: "Feedback-Datei ist größer als 5 MB.".into(),
        });
    }

    let content = read_to_string(feedback_path)?;
    let mut reader_name = None;
    let mut entries = Vec::new();
    let mut skipped_unknown = 0usize;

    let mut current_node_id: Option<String> = None;
    let mut current_chapter_title: Option<String> = None;
    let mut current_text_lines: Vec<String> = Vec::new();

    let flush_entry = |nid: &Option<String>,
                       title: &Option<String>,
                       lines: &[String],
                       entries: &mut Vec<BetaFeedbackEntry>,
                       skipped: &mut usize| {
        if let (Some(id), Some(t)) = (nid, title) {
            let text = lines.join("\n").trim().to_string();
            // Max 50.000 Zeichen pro Kapitel
            let text = if text.len() > 50000 {
                text[..50000].to_string()
            } else {
                text
            };

            // Nur hinzufügen, wenn tatsächlich Feedback vorhanden ist
            if !text.is_empty() {
                if crate::commands::validate_node_id(id).is_ok() {
                    entries.push(BetaFeedbackEntry {
                        node_id: id.clone(),
                        chapter_title: t.clone(),
                        text,
                    });
                } else {
                    *skipped += 1;
                }
            }
        }
    };

    let reader = BufReader::new(content.as_bytes());
    for line_res in reader.lines() {
        let line = line_res?;
        let trimmed = line.trim();

        if trimmed.starts_with("Leser:") {
            let val = trimmed.trim_start_matches("Leser:").trim();
            if !val.is_empty() && !val.contains("____") {
                reader_name = Some(val.to_string());
            }
            continue;
        }

        // Suche nach ## [node_id] Titel
        if trimmed.starts_with("## [") {
            flush_entry(
                &current_node_id,
                &current_chapter_title,
                &current_text_lines,
                &mut entries,
                &mut skipped_unknown,
            );
            current_text_lines.clear();

            if let Some(close_bracket) = trimmed.find(']') {
                let node_id = trimmed[4..close_bracket].trim().to_string();
                let chapter_title = trimmed[close_bracket + 1..].trim().to_string();
                current_node_id = Some(node_id);
                current_chapter_title = Some(chapter_title);
            }
        } else if current_node_id.is_some() {
            // HTML-Kommentare ignorieren
            if !trimmed.starts_with("<!--") {
                current_text_lines.push(line);
            }
        }
    }

    // Letzten Eintrag flushen
    flush_entry(
        &current_node_id,
        &current_chapter_title,
        &current_text_lines,
        &mut entries,
        &mut skipped_unknown,
    );

    let feedback_dir = project_dir.join("feedback");
    fs::create_dir_all(&feedback_dir)?;

    let now_str = Utc::now().format("%Y%m%dT%H%M%S").to_string();
    let batch_filename = format!("beta-{}.json", now_str);
    let batch_path = feedback_dir.join(&batch_filename);

    let batch = BetaFeedbackBatch {
        schema: "miranovel-beta-feedback/1".to_string(),
        imported_at: Utc::now().to_rfc3339(),
        source_file: feedback_path
            .file_name()
            .and_then(|s| s.to_str())
            .unwrap_or("feedback.md")
            .to_string(),
        reader: reader_name,
        entries: entries.clone(),
    };

    let batch_json = serde_json::to_string_pretty(&batch)?;
    write_atomic_str(&batch_path, &batch_json)?;

    Ok(BetaImportReport {
        imported_entries: entries.len(),
        skipped_unknown,
        batch_file: batch_filename,
    })
}

pub fn list_beta_feedback_internal(project_dir: &Path) -> CoreResult<Vec<BetaFeedbackBatch>> {
    let feedback_dir = project_dir.join("feedback");
    if !feedback_dir.exists() {
        return Ok(Vec::new());
    }

    let mut batches = Vec::new();
    for entry in fs::read_dir(&feedback_dir)? {
        let entry = entry?;
        let path = entry.path();
        let batch_opt = path
            .extension()
            .and_then(|s| s.to_str())
            .filter(|ext| *ext == "json")
            .and_then(|_| read_to_string(&path).ok())
            .and_then(|c| serde_json::from_str::<BetaFeedbackBatch>(&c).ok());
        if let Some(batch) = batch_opt {
            batches.push(batch);
        }
    }

    batches.sort_by(|a, b| b.imported_at.cmp(&a.imported_at));
    Ok(batches)
}
