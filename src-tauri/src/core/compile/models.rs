use super::markup::RichDocument;
use serde::{Deserialize, Serialize};
use std::collections::HashMap;

#[derive(Debug, Clone, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum SectionType {
    BookTitle,
    FrontMatter,
    Chapter,
    Scene,
    BackMatter,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum TargetFormat {
    HtmlPreview,
    Markdown,
    Epub3,
    TypstPdf,
    DocxNormseite,
    Rtf,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum CompilePreset {
    Normseite,
    PaperbackKdp,
    EbookEpub,
    CleanMarkdown,
    RtfManuscript,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SectionLayout {
    pub section_type: SectionType,
    pub prefix_template: String,
    pub include_title: bool,
    pub include_body: bool,
    pub page_break_before: bool,
    pub separator: Option<String>,
}

impl Default for SectionLayout {
    fn default() -> Self {
        Self {
            section_type: SectionType::Chapter,
            prefix_template: "Kapitel {n}: {title}".to_string(),
            include_title: true,
            include_body: true,
            page_break_before: true,
            separator: Some("* * *".to_string()),
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CompileMetadata {
    pub title: String,
    pub subtitle: Option<String>,
    pub author: String,
    pub publisher: Option<String>,
    pub language: String,
    pub isbn: Option<String>,
    pub year: Option<String>,
}

impl CompileMetadata {
    pub fn sanitize(&mut self) {
        if self.title.trim().is_empty() {
            self.title = "Unbenanntes Manuskript".to_string();
        }
        if self.language.trim().is_empty() {
            self.language = "de".to_string();
        }
    }
}

impl Default for CompileMetadata {
    fn default() -> Self {
        Self {
            title: "Unbenanntes Manuskript".to_string(),
            subtitle: None,
            author: String::new(),
            publisher: None,
            language: "de".to_string(),
            isbn: None,
            year: Some("2026".to_string()),
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CompileOptions {
    pub format: TargetFormat,
    pub preset: CompilePreset,
    pub metadata: CompileMetadata,
    pub filter_included_only: bool,
    pub excluded_node_ids: Vec<String>,
    pub scene_separator: String,
    #[serde(default)]
    pub section_layouts: HashMap<SectionType, SectionLayout>,
}

impl CompileOptions {
    pub fn ensure_layouts(&mut self) {
        self.metadata.sanitize();
        let default_layouts = Self::default_section_layouts(&self.scene_separator);
        for (k, v) in default_layouts {
            self.section_layouts.entry(k).or_insert(v);
        }
    }

    pub fn default_section_layouts(separator: &str) -> HashMap<SectionType, SectionLayout> {
        let mut section_layouts = HashMap::new();
        section_layouts.insert(
            SectionType::BookTitle,
            SectionLayout {
                section_type: SectionType::BookTitle,
                prefix_template: String::new(),
                include_title: true,
                include_body: false,
                page_break_before: true,
                separator: None,
            },
        );
        section_layouts.insert(
            SectionType::FrontMatter,
            SectionLayout {
                section_type: SectionType::FrontMatter,
                prefix_template: String::new(),
                include_title: true,
                include_body: true,
                page_break_before: true,
                separator: None,
            },
        );
        section_layouts.insert(
            SectionType::Chapter,
            SectionLayout {
                section_type: SectionType::Chapter,
                prefix_template: "Kapitel {n}: {title}".to_string(),
                include_title: true,
                include_body: true,
                page_break_before: true,
                separator: Some(separator.to_string()),
            },
        );
        section_layouts.insert(
            SectionType::Scene,
            SectionLayout {
                section_type: SectionType::Scene,
                prefix_template: String::new(),
                include_title: false,
                include_body: true,
                page_break_before: false,
                separator: Some(separator.to_string()),
            },
        );
        section_layouts.insert(
            SectionType::BackMatter,
            SectionLayout {
                section_type: SectionType::BackMatter,
                prefix_template: String::new(),
                include_title: true,
                include_body: true,
                page_break_before: true,
                separator: None,
            },
        );
        section_layouts
    }
}

impl Default for CompileOptions {
    fn default() -> Self {
        let separator = "* * *".to_string();
        let section_layouts = Self::default_section_layouts(&separator);

        Self {
            format: TargetFormat::HtmlPreview,
            preset: CompilePreset::Normseite,
            metadata: CompileMetadata::default(),
            filter_included_only: true,
            excluded_node_ids: Vec::new(),
            scene_separator: separator,
            section_layouts,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CompiledSection {
    pub id: String,
    pub section_type: SectionType,
    pub title: String,
    pub formatted_heading: String,
    pub content: String,
    #[serde(default)]
    pub document: RichDocument,
    pub word_count: usize,
    pub page_break_before: bool,
}

impl CompiledSection {
    /// Liefert die semantische Repräsentation. Für Altbestände, die noch kein
    /// `document` enthalten, wird der Inhalt einmalig nachgezogen.
    pub fn document(&self) -> RichDocument {
        if self.document.is_empty() && !self.content.trim().is_empty() {
            super::markup::parse_document(&self.content)
        } else {
            self.document.clone()
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CompileResult {
    pub total_words: usize,
    pub estimated_pages: usize,
    pub sections_count: usize,
    pub preview_html: String,
    pub raw_content: Option<String>,
}
