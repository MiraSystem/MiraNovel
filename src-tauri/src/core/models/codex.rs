use serde::{Deserialize, Deserializer, Serialize, Serializer};
use std::collections::HashMap;
use std::fmt;
use ulid::Ulid;

#[derive(Debug, Clone, PartialEq, Eq, Hash)]
pub enum CodexCategory {
    Character,
    Location,
    Item,
    Faction,
    Lore,
    Custom(String),
}

impl CodexCategory {
    pub fn as_str(&self) -> &str {
        match self {
            CodexCategory::Character => "character",
            CodexCategory::Location => "location",
            CodexCategory::Item => "item",
            CodexCategory::Faction => "faction",
            CodexCategory::Lore => "lore",
            CodexCategory::Custom(value) => value,
        }
    }

    #[allow(clippy::should_implement_trait)]
    pub fn from_str(value: &str) -> Self {
        match value.trim().to_lowercase().as_str() {
            "character" => CodexCategory::Character,
            "location" => CodexCategory::Location,
            "item" => CodexCategory::Item,
            "faction" => CodexCategory::Faction,
            "lore" => CodexCategory::Lore,
            _ => CodexCategory::Custom(value.trim().to_string()),
        }
    }

    pub fn is_character(&self) -> bool {
        matches!(self, CodexCategory::Character)
    }

    pub fn is_location(&self) -> bool {
        matches!(self, CodexCategory::Location)
    }
}

impl fmt::Display for CodexCategory {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str(self.as_str())
    }
}

impl Serialize for CodexCategory {
    fn serialize<S>(&self, serializer: S) -> Result<S::Ok, S::Error>
    where
        S: Serializer,
    {
        serializer.serialize_str(self.as_str())
    }
}

impl<'de> Deserialize<'de> for CodexCategory {
    fn deserialize<D>(deserializer: D) -> Result<Self, D::Error>
    where
        D: Deserializer<'de>,
    {
        let value = String::deserialize(deserializer)?;
        Ok(CodexCategory::from_str(&value))
    }
}

/// Verknüpfung zwischen Codex-Einträgen. Wird für die Migration alter
/// Beziehungen gelesen, aber nie stillschweigend als Atlas-Beziehung
/// interpretiert.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Default)]
#[serde(rename_all = "camelCase")]
pub struct CodexReference {
    #[serde(default)]
    pub target_id: String,

    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub relation_type: Option<String>,

    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub notes: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct CodexFrontmatter {
    pub id: String,
    pub category: CodexCategory,
    pub name: String,

    #[serde(default)]
    pub aliases: Vec<String>,

    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub image: Option<String>,

    #[serde(default)]
    pub tags: Vec<String>,

    #[serde(default)]
    pub fields: HashMap<String, String>,

    /// Vom Frontend unterstützte dynamische Felder. Diese Werte waren zuvor
    /// nicht im Rust-Modell und gingen beim Speichern verloren.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub dynamic_fields: Option<HashMap<String, serde_json::Value>>,

    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub related_entry_ids: Option<Vec<String>>,

    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub references: Option<Vec<CodexReference>>,
}

impl CodexFrontmatter {
    pub fn new(name: impl Into<String>, category: CodexCategory) -> Self {
        Self {
            id: Ulid::new().to_string(),
            category,
            name: name.into(),
            aliases: Vec::new(),
            image: None,
            tags: Vec::new(),
            fields: HashMap::new(),
            dynamic_fields: None,
            related_entry_ids: None,
            references: None,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct CodexEntry {
    #[serde(flatten)]
    pub frontmatter: CodexFrontmatter,

    #[serde(default)]
    pub body: String,
}

impl CodexEntry {
    pub fn new(name: impl Into<String>, category: CodexCategory) -> Self {
        Self {
            frontmatter: CodexFrontmatter::new(name, category),
            body: String::new(),
        }
    }

    pub fn id(&self) -> &str {
        &self.frontmatter.id
    }

    pub fn name(&self) -> &str {
        &self.frontmatter.name
    }

    pub fn category(&self) -> &CodexCategory {
        &self.frontmatter.category
    }

    pub fn aliases(&self) -> &[String] {
        &self.frontmatter.aliases
    }

    pub fn references(&self) -> &[CodexReference] {
        self.frontmatter.references.as_deref().unwrap_or(&[])
    }

    pub fn field(&self, key: &str) -> Option<&str> {
        self.frontmatter.fields.get(key).map(String::as_str)
    }

    /// Alle Namen, unter denen die Entität im Text vorkommen kann.
    pub fn all_names(&self) -> Vec<String> {
        let mut names = vec![self.name().to_string()];
        names.extend(self.aliases().iter().cloned());
        for key in ["nickname", "nicknames", "aliases", "alternativeNames"] {
            if let Some(value) = self.frontmatter.fields.get(key) {
                names.extend(
                    value
                        .split([',', ';', '|'])
                        .map(str::trim)
                        .filter(|part| !part.is_empty())
                        .map(str::to_string),
                );
            }
        }
        names.sort();
        names.dedup_by(|a, b| a.eq_ignore_ascii_case(b));
        names
    }

    pub fn serialize(&self) -> Result<String, serde_yaml::Error> {
        let mut yaml_str = serde_yaml::to_string(&self.frontmatter)?;

        if !yaml_str.ends_with('\n') {
            yaml_str.push('\n');
        }

        Ok(format!("---\n{}---\n\n{}", yaml_str, self.body))
    }

    pub fn parse(content: &str) -> Option<Self> {
        Self::try_parse(content).ok()
    }

    pub fn try_parse(content: &str) -> Result<Self, String> {
        let (yaml_str, body) = split_frontmatter(content)?;

        let frontmatter: CodexFrontmatter =
            serde_yaml::from_str(yaml_str).map_err(|e| format!("Ungültiges YAML: {}", e))?;

        Ok(Self {
            frontmatter,
            body: body.to_string(),
        })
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

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn custom_categories_roundtrip() {
        let mut entry = CodexEntry::new("Magie", CodexCategory::Custom("magic".to_string()));
        entry
            .frontmatter
            .dynamic_fields
            .get_or_insert_with(HashMap::new)
            .insert("stufe".into(), serde_json::json!(4));
        entry.frontmatter.references = Some(vec![CodexReference {
            target_id: "abc".into(),
            relation_type: Some("mentor".into()),
            notes: Some("lehrt".into()),
        }]);

        let text = entry.serialize().expect("serialize");
        let parsed = CodexEntry::try_parse(&text).expect("parse");
        assert_eq!(parsed.frontmatter.category.as_str(), "magic");
        assert_eq!(parsed.references().len(), 1);
        assert!(parsed.frontmatter.dynamic_fields.is_some());
    }

    #[test]
    fn all_names_include_aliases_and_nicknames() {
        let mut entry = CodexEntry::new("Anna", CodexCategory::Character);
        entry.frontmatter.aliases = vec!["Anni".into()];
        entry
            .frontmatter
            .fields
            .insert("nickname".into(), "Ann, A.".into());
        let names = entry.all_names();
        assert!(names.contains(&"Anna".to_string()));
        assert!(names.contains(&"Anni".to_string()));
        assert!(names.contains(&"Ann".to_string()));
    }
}
