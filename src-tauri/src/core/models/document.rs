use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use ulid::Ulid;

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct DocumentFrontmatter {
    pub id: String,

    #[serde(default = "default_doc_language")]
    pub language: String,

    pub updated_at: DateTime<Utc>,

    #[serde(default)]
    pub word_count: usize,

    #[serde(default)]
    pub char_count: usize,
}

fn default_doc_language() -> String {
    "de-DE".to_string()
}

impl DocumentFrontmatter {
    pub fn new(id: impl Into<String>) -> Self {
        Self {
            id: id.into(),
            language: default_doc_language(),
            updated_at: Utc::now(),
            word_count: 0,
            char_count: 0,
        }
    }

    pub fn touch(&mut self) {
        self.updated_at = Utc::now();
    }

    pub fn update_counts(&mut self, text: &str) {
        self.word_count = text.split_whitespace().count();
        self.char_count = text.chars().count();
        self.touch();
    }
}

impl Default for DocumentFrontmatter {
    fn default() -> Self {
        Self::new(Ulid::new().to_string())
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Default)]
#[serde(rename_all = "camelCase")]
pub struct DocumentTargets {
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub target_words: Option<usize>,

    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub deadline: Option<DateTime<Utc>>,
}

impl DocumentTargets {
    pub fn is_overdue(&self) -> bool {
        self.deadline
            .map(|deadline| deadline < Utc::now())
            .unwrap_or(false)
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Default)]
#[serde(rename_all = "camelCase")]
pub struct DocumentMeta {
    pub node_id: String,

    #[serde(default)]
    pub synopsis: String,

    #[serde(default)]
    pub notes: String,

    #[serde(default)]
    pub keywords: Vec<String>,

    #[serde(default)]
    pub targets: DocumentTargets,

    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub story_date: Option<String>,

    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub story_time: Option<String>,

    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub scene_number: Option<u32>,

    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub chapter_number: Option<u32>,

    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub goal: Option<String>,

    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub conflict: Option<String>,

    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub turning_point: Option<String>,

    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub pov_character_id: Option<String>,

    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub character_ids: Option<Vec<String>>,

    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub setting_location_id: Option<String>,

    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub location_ids: Option<Vec<String>>,

    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub research_ids: Option<Vec<String>>,

    /// Referenzen auf Atlas-Ereignisse. Szenen speichern nur IDs,
    /// niemals Kopien der Ereignis- oder Figurendatensätze.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub event_ids: Option<Vec<String>>,

    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub pov: Option<String>,

    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub setting: Option<String>,

    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub status: Option<String>,

    #[serde(default, skip_serializing_if = "HashMap::is_empty")]
    pub custom: HashMap<String, String>,
}

impl DocumentMeta {
    pub fn new(node_id: impl Into<String>) -> Self {
        Self {
            node_id: node_id.into(),
            ..Default::default()
        }
    }
}

#[derive(Debug, Clone, PartialEq)]
pub struct ParsedMiraMark {
    pub frontmatter: DocumentFrontmatter,
    pub body: String,
}

impl ParsedMiraMark {
    pub fn new(frontmatter: DocumentFrontmatter, body: impl Into<String>) -> Self {
        Self {
            frontmatter,
            body: body.into(),
        }
    }

    pub fn parse(content: &str) -> Option<Self> {
        Self::try_parse(content).ok()
    }

    pub fn parse_frontmatter(content: &str) -> Option<DocumentFrontmatter> {
        let (yaml_str, _) = split_frontmatter(content).ok()?;
        serde_yaml::from_str(yaml_str).ok()
    }

    pub fn try_parse(content: &str) -> Result<Self, String> {
        let (yaml_str, body) = split_frontmatter(content)?;

        let frontmatter: DocumentFrontmatter =
            serde_yaml::from_str(yaml_str).map_err(|e| format!("Ungültiges YAML: {}", e))?;

        Ok(Self {
            frontmatter,
            body: body.to_string(),
        })
    }

    pub fn serialize(&self) -> Result<String, serde_yaml::Error> {
        let mut yaml_str = serde_yaml::to_string(&self.frontmatter)?;

        if !yaml_str.ends_with('\n') {
            yaml_str.push('\n');
        }

        Ok(format!("---\n{}---\n\n{}", yaml_str, self.body))
    }
}

fn split_frontmatter(content: &str) -> Result<(&str, &str), String> {
    // Optional BOM entfernen
    let content = content.strip_prefix('\u{feff}').unwrap_or(content);

    let trimmed = content.trim_start();
    let rest = trimmed
        .strip_prefix("---")
        .ok_or_else(|| "Frontmatter fehlt: Datei muss mit --- beginnen.".to_string())?;

    let mut offset = 0usize;

    for line in rest.split_inclusive('\n') {
        let next = offset + line.len();
        let line_content = line.trim_end_matches(['\r', '\n']);

        if line_content.trim() == "---" {
            let yaml = &rest[..offset];
            let body = rest.get(next..).unwrap_or("");
            let body = body.trim_start_matches(['\r', '\n']);

            return Ok((yaml, body));
        }

        offset = next;
    }

    Err("Frontmatter unvollständig: schließendes --- fehlt.".to_string())
}
