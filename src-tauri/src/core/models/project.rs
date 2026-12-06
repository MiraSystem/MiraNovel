use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use ulid::Ulid;

pub const CURRENT_FORMAT_VERSION: u32 = 1;

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct TypographySettings {
    #[serde(default = "default_smart_quotes")]
    pub smart_quotes: String,

    #[serde(default = "default_true")]
    pub smart_dashes: bool,
}

fn default_smart_quotes() -> String {
    "germanDouble".to_string()
}

fn default_true() -> bool {
    true
}

impl Default for TypographySettings {
    fn default() -> Self {
        Self {
            smart_quotes: default_smart_quotes(),
            smart_dashes: true,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct BackupSettings {
    #[serde(default = "default_true")]
    pub enabled: bool,

    #[serde(default = "default_backup_interval")]
    pub interval_minutes: u32,

    #[serde(default = "default_max_backups")]
    pub max_backups: usize,
}

fn default_backup_interval() -> u32 {
    30
}

fn default_max_backups() -> usize {
    10
}

impl Default for BackupSettings {
    fn default() -> Self {
        Self {
            enabled: true,
            interval_minutes: default_backup_interval(),
            max_backups: default_max_backups(),
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Default)]
#[serde(rename_all = "camelCase")]
pub struct WritingGoal {
    #[serde(default)]
    pub target_words: usize,
    #[serde(default)]
    pub daily_target: usize,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub deadline: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct ProjectSettings {
    #[serde(default = "default_language")]
    pub default_language: String,

    #[serde(default)]
    pub typography: TypographySettings,

    #[serde(default = "default_autosave_seconds")]
    pub auto_save_interval_seconds: u32,

    #[serde(default)]
    pub backup: BackupSettings,

    #[serde(default)]
    pub writing_goal: WritingGoal,
}

fn default_language() -> String {
    "de-DE".to_string()
}

fn default_autosave_seconds() -> u32 {
    2
}

impl Default for ProjectSettings {
    fn default() -> Self {
        Self {
            default_language: default_language(),
            typography: TypographySettings::default(),
            auto_save_interval_seconds: default_autosave_seconds(),
            backup: BackupSettings::default(),
            writing_goal: WritingGoal::default(),
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct ProjectLabel {
    pub id: String,
    pub name: String,
    pub color: String,
}

impl ProjectLabel {
    pub fn new(name: impl Into<String>, color: impl Into<String>) -> Self {
        Self {
            id: Ulid::new().to_string(),
            name: name.into(),
            color: color.into(),
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct ProjectStatus {
    pub id: String,
    pub name: String,
    pub color: String,
}

impl ProjectStatus {
    pub fn new(name: impl Into<String>, color: impl Into<String>) -> Self {
        Self {
            id: Ulid::new().to_string(),
            name: name.into(),
            color: color.into(),
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct Project {
    #[serde(default = "default_format_version")]
    pub format_version: u32,

    pub id: String,
    pub title: String,

    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub subtitle: Option<String>,

    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub author: Option<String>,

    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,

    #[serde(default)]
    pub settings: ProjectSettings,

    #[serde(default)]
    pub labels: Vec<ProjectLabel>,

    #[serde(default)]
    pub statuses: Vec<ProjectStatus>,
}

fn default_format_version() -> u32 {
    CURRENT_FORMAT_VERSION
}

impl Project {
    pub fn new(title: impl Into<String>, author: Option<String>) -> Self {
        let now = Utc::now();

        Self {
            format_version: CURRENT_FORMAT_VERSION,
            id: Ulid::new().to_string(),
            title: title.into(),
            subtitle: None,
            author,
            created_at: now,
            updated_at: now,
            settings: ProjectSettings::default(),
            labels: Self::default_labels(),
            statuses: Self::default_statuses(),
        }
    }

    pub fn touch(&mut self) {
        self.updated_at = Utc::now();
    }

    pub fn migrate(&mut self) {
        if self.format_version < CURRENT_FORMAT_VERSION {
            self.format_version = CURRENT_FORMAT_VERSION;
            self.touch();
        }
    }

    pub fn set_title(&mut self, title: impl Into<String>) {
        self.title = title.into();
        self.touch();
    }

    pub fn set_subtitle(&mut self, subtitle: Option<String>) {
        self.subtitle = subtitle.filter(|s| !s.trim().is_empty());
        self.touch();
    }

    pub fn set_author(&mut self, author: Option<String>) {
        self.author = author.filter(|a| !a.trim().is_empty());
        self.touch();
    }

    pub fn find_label(&self, id: &str) -> Option<&ProjectLabel> {
        self.labels.iter().find(|l| l.id == id)
    }

    pub fn add_label(&mut self, name: impl Into<String>, color: impl Into<String>) -> ProjectLabel {
        let label = ProjectLabel::new(name, color);
        self.labels.push(label.clone());
        self.touch();
        label
    }

    pub fn rename_label(&mut self, id: &str, name: impl Into<String>) -> bool {
        let name = name.into();
        let name = name.trim().to_string();

        if name.is_empty() {
            return false;
        }

        let found = if let Some(label) = self.labels.iter_mut().find(|l| l.id == id) {
            label.name = name;
            true
        } else {
            false
        };

        if found {
            self.touch();
        }

        found
    }

    pub fn set_label_color(&mut self, id: &str, color: impl Into<String>) -> bool {
        let color = color.into();

        let found = if let Some(label) = self.labels.iter_mut().find(|l| l.id == id) {
            label.color = color;
            true
        } else {
            false
        };

        if found {
            self.touch();
        }

        found
    }

    pub fn remove_label(&mut self, id: &str) -> bool {
        let before = self.labels.len();

        self.labels.retain(|l| l.id != id);

        let removed = self.labels.len() != before;

        if removed {
            self.touch();
        }

        removed
    }

    pub fn find_status(&self, id: &str) -> Option<&ProjectStatus> {
        self.statuses.iter().find(|s| s.id == id)
    }

    pub fn add_status(
        &mut self,
        name: impl Into<String>,
        color: impl Into<String>,
    ) -> ProjectStatus {
        let status = ProjectStatus::new(name, color);
        self.statuses.push(status.clone());
        self.touch();
        status
    }

    pub fn rename_status(&mut self, id: &str, name: impl Into<String>) -> bool {
        let name = name.into();
        let name = name.trim().to_string();

        if name.is_empty() {
            return false;
        }

        let found = if let Some(status) = self.statuses.iter_mut().find(|s| s.id == id) {
            status.name = name;
            true
        } else {
            false
        };

        if found {
            self.touch();
        }

        found
    }

    pub fn set_status_color(&mut self, id: &str, color: impl Into<String>) -> bool {
        let color = color.into();

        let found = if let Some(status) = self.statuses.iter_mut().find(|s| s.id == id) {
            status.color = color;
            true
        } else {
            false
        };

        if found {
            self.touch();
        }

        found
    }

    pub fn remove_status(&mut self, id: &str) -> bool {
        let before = self.statuses.len();

        self.statuses.retain(|s| s.id != id);

        let removed = self.statuses.len() != before;

        if removed {
            self.touch();
        }

        removed
    }

    pub fn default_labels() -> Vec<ProjectLabel> {
        vec![
            ProjectLabel {
                id: "lbl_idee".into(),
                name: "Idee".into(),
                color: "#06b6d4".into(),
            },
            ProjectLabel {
                id: "lbl_kapitel".into(),
                name: "Hauptkapitel".into(),
                color: "#3b82f6".into(),
            },
            ProjectLabel {
                id: "lbl_nebenplot".into(),
                name: "Nebenplot".into(),
                color: "#a855f7".into(),
            },
        ]
    }

    pub fn default_statuses() -> Vec<ProjectStatus> {
        vec![
            ProjectStatus {
                id: "st_angefangen".into(),
                name: "Angefangen".into(),
                color: "#ef4444".into(),
            },
            ProjectStatus {
                id: "st_in_arbeit".into(),
                name: "In Arbeit".into(),
                color: "#eab308".into(),
            },
            ProjectStatus {
                id: "st_fertig".into(),
                name: "Fertig".into(),
                color: "#22c55e".into(),
            },
        ]
    }
}
