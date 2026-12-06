pub mod docx_formatter;
pub mod docx_generator;
pub mod epub_generator;
pub mod html;
pub mod markdown_renderer;
pub mod markup;
pub mod models;
pub mod pipeline;
pub mod rtf;
pub mod typst;
pub mod validator;

#[cfg(test)]
mod export_tests;
#[cfg(test)]
mod tests;

pub use self::docx_generator::DocxGenerator;
pub use self::epub_generator::EpubGenerator;
pub use self::html::HtmlRenderer;
pub use self::markdown_renderer::MarkdownRenderer;
pub use self::models::{
    CompileMetadata, CompileOptions, CompilePreset, CompileResult, TargetFormat,
};
pub use self::pipeline::CompilePipeline;
pub use self::rtf::RtfGenerator;
pub use self::typst::TypstGenerator;
pub use self::validator::ExportValidator;

// Kompatibilitätsmodule für bestehende Pfade
pub mod docx {
    pub use super::docx_generator::DocxGenerator;
}
pub mod epub {
    pub use super::epub_generator::EpubGenerator;
}

use crate::core::error::{CoreError, CoreResult};
use crate::core::io::project_io::ProjectIo;
use std::collections::HashMap;
use std::fs;
use std::path::Path;
use std::process::Command;

pub struct CompileEngine;

impl CompileEngine {
    pub fn preview(
        project_dir: &Path,
        options: &CompileOptions,
        max_sections: Option<usize>,
    ) -> CoreResult<CompileResult> {
        let (_project, binder) = ProjectIo::open_project(project_dir)?;
        let contents = Self::load_all_contents(project_dir, &binder.nodes)?;
        let sections = CompilePipeline::build_sections(&binder.nodes, &contents, options);
        let (total_words, estimated_pages) = CompilePipeline::calculate_stats(&sections);
        let preview_html = HtmlRenderer::render(&sections, options, max_sections);

        Ok(CompileResult {
            total_words,
            estimated_pages,
            sections_count: sections.len(),
            preview_html,
            raw_content: None,
        })
    }

    pub fn compile(
        project_dir: &Path,
        options: &CompileOptions,
        output_file: &Path,
    ) -> CoreResult<CompileResult> {
        let (_project, binder) = ProjectIo::open_project(project_dir)?;
        let contents = Self::load_all_contents(project_dir, &binder.nodes)?;
        let sections = CompilePipeline::build_sections(&binder.nodes, &contents, options);
        let (total_words, estimated_pages) = CompilePipeline::calculate_stats(&sections);

        let parent = output_file.parent().unwrap_or(Path::new("."));
        fs::create_dir_all(parent)?;

        // Transaktionssicheres Schreiben über temporäre Datei
        let mut temp_target = tempfile::Builder::new()
            .prefix(".mn_exp_")
            .tempfile_in(parent)?;

        let mut raw_content = None;

        match options.format {
            TargetFormat::Epub3 => {
                EpubGenerator::generate(&mut temp_target, &sections, options)?;
            }
            TargetFormat::DocxNormseite => {
                DocxGenerator::generate(&mut temp_target, &sections, options)?;
            }
            TargetFormat::Rtf => {
                RtfGenerator::generate(&mut temp_target, &sections, options)?;
            }
            TargetFormat::TypstPdf => {
                let typ_code = TypstGenerator::generate(&sections, options);
                let ext = output_file
                    .extension()
                    .and_then(|s| s.to_str())
                    .unwrap_or("");

                if ext.eq_ignore_ascii_case("typ") {
                    std::io::Write::write_all(&mut temp_target, typ_code.as_bytes())?;
                    raw_content = Some(typ_code);
                } else {
                    let temp_typ = tempfile::Builder::new()
                        .prefix(".mn_typ_")
                        .suffix(".typ")
                        .tempfile_in(parent)?;
                    fs::write(temp_typ.path(), &typ_code)?;

                    let mut typst_cmd = Command::new("typst");
                    if let Ok(exe_dir) = std::env::current_exe()
                        .map(|p| p.parent().unwrap_or(Path::new("")).to_path_buf())
                    {
                        let candidates = [
                            exe_dir.join("typst"),
                            exe_dir.join("typst-x86_64-unknown-linux-gnu"),
                            exe_dir.join("binaries/typst-x86_64-unknown-linux-gnu"),
                        ];
                        for c in candidates {
                            if c.exists() {
                                typst_cmd = Command::new(c);
                                break;
                            }
                        }
                    }

                    match typst_cmd
                        .arg("compile")
                        .arg("--format")
                        .arg("pdf")
                        .arg(temp_typ.path())
                        .arg(temp_target.path())
                        .output()
                    {
                        Ok(output) if output.status.success() => {
                            raw_content = Some(typ_code);
                        }
                        Ok(output) => {
                            let stderr = String::from_utf8_lossy(&output.stderr);
                            return Err(CoreError::Export(format!(
                                "EXPORT_TYPST_FAILED: {}",
                                stderr.trim()
                            )));
                        }
                        Err(e) if e.kind() == std::io::ErrorKind::NotFound => {
                            return Err(CoreError::Export(
                                "EXPORT_TYPST_FAILED: Typst CLI ist auf diesem System nicht installiert. Bitte installieren Sie 'typst' (https://typst.app) für PDF-Exporte.".into()
                            ));
                        }
                        Err(e) => {
                            return Err(CoreError::Export(format!(
                                "EXPORT_TYPST_FAILED: Fehler beim Aufruf von typst: {}",
                                e
                            )));
                        }
                    }
                }
            }
            TargetFormat::Markdown => {
                let extension = output_file
                    .extension()
                    .and_then(|value| value.to_str())
                    .unwrap_or("md");
                let content = if extension.eq_ignore_ascii_case("txt") {
                    MarkdownRenderer::render_plain(&sections, options)
                } else {
                    MarkdownRenderer::render_markdown(&sections, options)
                };
                std::io::Write::write_all(&mut temp_target, content.as_bytes())?;
                raw_content = Some(content);
            }
            TargetFormat::HtmlPreview => {
                let html = HtmlRenderer::render(&sections, options, None);
                std::io::Write::write_all(&mut temp_target, html.as_bytes())?;
                raw_content = Some(html);
            }
        }

        // 1. Zieldatei validieren vor dem atomaren Verschieben
        let sample_snippet = sections
            .first()
            .map(|s| s.title.as_str())
            .filter(|t| !t.trim().is_empty());
        ExportValidator::validate_file(temp_target.path(), &options.format, sample_snippet)?;

        // 2. Atomar an den Zielort verschieben
        temp_target
            .persist(output_file)
            .map_err(|e| CoreError::Export(format!("Speichern fehlgeschlagen: {}", e)))?;

        let preview_html = HtmlRenderer::render(&sections, options, Some(3));

        Ok(CompileResult {
            total_words,
            estimated_pages,
            sections_count: sections.len(),
            preview_html,
            raw_content,
        })
    }

    pub fn render_markdown_export(
        sections: &[models::CompiledSection],
        options: &CompileOptions,
    ) -> String {
        MarkdownRenderer::render_markdown(sections, options)
    }

    pub fn render_plain_export(
        sections: &[models::CompiledSection],
        options: &CompileOptions,
    ) -> String {
        MarkdownRenderer::render_plain(sections, options)
    }

    pub fn load_all_contents(
        project_dir: &Path,
        nodes: &[crate::core::models::binder::BinderNode],
    ) -> CoreResult<HashMap<String, String>> {
        let mut map = HashMap::new();
        for node in nodes {
            if node.node_type != crate::core::models::binder::NodeType::Text {
                continue;
            }
            match ProjectIo::load_miramark(project_dir, &node.id) {
                Ok(parsed) => {
                    map.insert(node.id.clone(), parsed.body);
                }
                Err(CoreError::DocumentNotFound(_)) => {
                    map.insert(node.id.clone(), String::new());
                }
                Err(e) => {
                    return Err(CoreError::Export(format!(
                        "Dokument '{}' ({}) konnte nicht geladen werden: {}",
                        node.title, node.id, e
                    )));
                }
            }
        }
        Ok(map)
    }
}
