use serde::{Deserialize, Serialize};
use std::collections::HashSet;
use std::fs;
use std::path::{Path, PathBuf};

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct IgnoredList {
    pub fingerprints: HashSet<String>,
    pub rules: HashSet<String>,
}

pub struct IgnoreManager;

impl IgnoreManager {
    pub fn ignored_file_path(project_dir: &Path) -> PathBuf {
        project_dir.join("lektorat").join("ignored.json")
    }

    pub fn load_ignored(project_dir: &Path) -> IgnoredList {
        let path = Self::ignored_file_path(project_dir);
        if !path.exists() {
            return IgnoredList::default();
        }
        fs::read_to_string(&path)
            .ok()
            .and_then(|s| serde_json::from_str(&s).ok())
            .unwrap_or_default()
    }

    pub fn save_ignored(project_dir: &Path, list: &IgnoredList) -> Result<(), String> {
        let path = Self::ignored_file_path(project_dir);
        if let Some(parent) = path.parent() {
            fs::create_dir_all(parent).map_err(|e| e.to_string())?;
        }
        let content = serde_json::to_string_pretty(list).map_err(|e| e.to_string())?;
        fs::write(&path, content).map_err(|e| e.to_string())
    }

    pub fn add_fingerprint(project_dir: &Path, fingerprint: &str) -> Result<(), String> {
        let mut list = Self::load_ignored(project_dir);
        list.fingerprints.insert(fingerprint.trim().to_string());
        Self::save_ignored(project_dir, &list)
    }

    pub fn remove_fingerprint(project_dir: &Path, fingerprint: &str) -> Result<(), String> {
        let mut list = Self::load_ignored(project_dir);
        list.fingerprints.remove(fingerprint.trim());
        Self::save_ignored(project_dir, &list)
    }

    pub fn add_rule(project_dir: &Path, rule_id: &str) -> Result<(), String> {
        let mut list = Self::load_ignored(project_dir);
        list.rules.insert(rule_id.trim().to_string());
        Self::save_ignored(project_dir, &list)
    }
}
