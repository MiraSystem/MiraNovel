use crate::core::error::{CoreError, CoreResult};
use std::fs::File;
use std::io::Read;
use std::path::Path;
use zip::ZipArchive;

pub struct ExportValidator;

impl ExportValidator {
    /// Überprüft eine exportierte Datei anhand ihres erwarteten Formats und Inhalts.
    /// Gibt `Ok(())` zurück, wenn die Datei valide und nicht leer ist.
    pub fn validate_file(
        path: &Path,
        expected_format: &super::models::TargetFormat,
        expected_text_snippet: Option<&str>,
    ) -> CoreResult<()> {
        if !path.is_file() {
            return Err(CoreError::Export(format!(
                "EXPORT_FAILED: Zieldatei wurde nicht erstellt: {}",
                path.display()
            )));
        }

        let metadata = std::fs::metadata(path)?;
        let size = metadata.len();
        if size == 0 {
            return Err(CoreError::Export(format!(
                "EXPORT_SOURCE_EMPTY: Exportierte Datei ist 0 Bytes groß: {}",
                path.display()
            )));
        }

        match expected_format {
            super::models::TargetFormat::DocxNormseite => {
                Self::validate_docx(path, expected_text_snippet)
            }
            super::models::TargetFormat::Epub3 => Self::validate_epub(path, expected_text_snippet),
            super::models::TargetFormat::Rtf => Self::validate_rtf(path, expected_text_snippet),
            super::models::TargetFormat::TypstPdf => {
                let ext = path.extension().and_then(|s| s.to_str()).unwrap_or("");
                if ext.eq_ignore_ascii_case("pdf") {
                    Self::validate_pdf(path, expected_text_snippet)
                } else if ext.eq_ignore_ascii_case("typ") {
                    Self::validate_typst_src(path, expected_text_snippet)
                } else {
                    Err(CoreError::Export(format!(
                        "EXPORT_FORMAT_UNSUPPORTED: Unbekannte Dateiendung: {}",
                        ext
                    )))
                }
            }
            super::models::TargetFormat::Markdown => {
                Self::validate_markdown(path, expected_text_snippet)
            }
            super::models::TargetFormat::HtmlPreview => {
                Self::validate_html(path, expected_text_snippet)
            }
        }
    }

    pub fn validate_docx(path: &Path, snippet: Option<&str>) -> CoreResult<()> {
        let file = File::open(path)?;
        let mut archive = ZipArchive::new(file).map_err(|e| {
            CoreError::Export(format!(
                "EXPORT_INVALID_DOCX: Datei ist kein gültiges ZIP/DOCX-Archiv ({}): {}",
                path.display(),
                e
            ))
        })?;

        // OOXML-Pflichtdateien prüfen
        archive.by_name("[Content_Types].xml").map_err(|_| {
            CoreError::Export("EXPORT_INVALID_DOCX: Fehlende [Content_Types].xml".into())
        })?;
        archive
            .by_name("_rels/.rels")
            .map_err(|_| CoreError::Export("EXPORT_INVALID_DOCX: Fehlende _rels/.rels".into()))?;
        let mut doc_file = archive.by_name("word/document.xml").map_err(|_| {
            CoreError::Export("EXPORT_INVALID_DOCX: Fehlende word/document.xml".into())
        })?;

        let mut content = String::new();
        doc_file.read_to_string(&mut content)?;

        if !content.contains("http://schemas.openxmlformats.org/wordprocessingml/2006/main") {
            return Err(CoreError::Export(
                "EXPORT_INVALID_DOCX: Ungültiger XML-Namespace in document.xml".into(),
            ));
        }

        if let Some(snip) = snippet
            && !content.contains(snip)
        {
            return Err(CoreError::Export(format!(
                "EXPORT_INVALID_DOCX: Erwarteter Text '{}' nicht in document.xml gefunden",
                snip
            )));
        }

        Ok(())
    }

    pub fn validate_epub(path: &Path, snippet: Option<&str>) -> CoreResult<()> {
        let file = File::open(path)?;
        let mut archive = ZipArchive::new(file).map_err(|e| {
            CoreError::Export(format!(
                "EXPORT_INVALID_EPUB: Datei ist kein gültiges ZIP/EPUB-Archiv: {}",
                e
            ))
        })?;

        // 1. mimetype prüfen
        let mime_str = {
            let mut mime_entry = archive
                .by_name("mimetype")
                .map_err(|_| CoreError::Export("EXPORT_INVALID_EPUB: Fehlender mimetype".into()))?;
            let mut s = String::new();
            mime_entry.read_to_string(&mut s)?;
            s
        };
        if mime_str.trim() != "application/epub+zip" {
            return Err(CoreError::Export(format!(
                "EXPORT_INVALID_EPUB: Ungültiger MimeType: {}",
                mime_str
            )));
        }

        // 2. META-INF/container.xml
        archive
            .by_name("META-INF/container.xml")
            .map_err(|_| CoreError::Export("EXPORT_INVALID_EPUB: Fehlende container.xml".into()))?;

        // 3. content.opf
        let opf_str = {
            let mut opf_entry = archive.by_name("OEBPS/content.opf").map_err(|_| {
                CoreError::Export("EXPORT_INVALID_EPUB: Fehlende content.opf".into())
            })?;
            let mut s = String::new();
            opf_entry.read_to_string(&mut s)?;
            s
        };

        if let Some(snip) = snippet {
            let mut found = opf_str.contains(snip);
            if !found {
                for i in 0..archive.len() {
                    let mut entry = archive.by_index(i)?;
                    let name = entry.name().to_string();
                    if name.ends_with(".xhtml") || name.ends_with(".html") {
                        let mut chap = String::new();
                        let _ = entry.read_to_string(&mut chap);
                        if chap.contains(snip) {
                            found = true;
                            break;
                        }
                    }
                }
            }
            if !found {
                return Err(CoreError::Export(format!(
                    "EXPORT_INVALID_EPUB: Erwarteter Text '{}' nicht in EPUB gefunden",
                    snip
                )));
            }
        }

        Ok(())
    }

    pub fn validate_rtf(path: &Path, snippet: Option<&str>) -> CoreResult<()> {
        let content = std::fs::read_to_string(path)?;
        if !content.starts_with("{\\rtf") && !content.starts_with("{\\urtf") {
            return Err(CoreError::Export(
                "EXPORT_INVALID_RTF: Datei beginnt nicht mit {\\rtf".into(),
            ));
        }

        if !content.trim_end().ends_with('}') {
            return Err(CoreError::Export(
                "EXPORT_INVALID_RTF: Datei endet nicht mit schließender Klammer '}'".into(),
            ));
        }

        if let Some(snip) = snippet {
            for word in snip.split_whitespace() {
                let ascii: String = word.chars().filter(|c| c.is_ascii_alphanumeric()).collect();
                if !ascii.is_empty() && !content.contains(&ascii) {
                    return Err(CoreError::Export(format!(
                        "EXPORT_INVALID_RTF: Wort '{ascii}' nicht in RTF gefunden"
                    )));
                }
            }
        }

        Ok(())
    }

    pub fn validate_pdf(path: &Path, _snippet: Option<&str>) -> CoreResult<()> {
        let mut buf = [0u8; 5];
        let mut f = File::open(path)?;
        f.read_exact(&mut buf)?;
        if &buf != b"%PDF-" {
            return Err(CoreError::Export(
                "EXPORT_INVALID_PDF: Datei besitzt keine gültige PDF-Signatur (%PDF-)".into(),
            ));
        }
        Ok(())
    }

    pub fn validate_typst_src(path: &Path, snippet: Option<&str>) -> CoreResult<()> {
        let content = std::fs::read_to_string(path)?;
        if let Some(snip) = snippet
            && !content.contains(snip)
        {
            return Err(CoreError::Export(format!(
                "EXPORT_INVALID_TYPST: Erwarteter Text '{}' nicht in Typst-Quelle gefunden",
                snip
            )));
        }
        Ok(())
    }

    pub fn validate_markdown(path: &Path, snippet: Option<&str>) -> CoreResult<()> {
        let content = std::fs::read_to_string(path)?;
        if let Some(snip) = snippet
            && !content.contains(snip)
        {
            return Err(CoreError::Export(format!(
                "EXPORT_INVALID_MARKDOWN: Erwarteter Text '{}' nicht in Datei gefunden",
                snip
            )));
        }
        Ok(())
    }

    pub fn validate_html(path: &Path, snippet: Option<&str>) -> CoreResult<()> {
        let content = std::fs::read_to_string(path)?;
        if let Some(snip) = snippet
            && !content.contains(snip)
        {
            return Err(CoreError::Export(format!(
                "EXPORT_INVALID_HTML: Erwarteter Text '{}' nicht in HTML gefunden",
                snip
            )));
        }
        Ok(())
    }
}
