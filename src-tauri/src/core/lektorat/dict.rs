use std::fs;
use std::path::{Path, PathBuf};

pub struct DictManager;

impl DictManager {
    fn user_dict_dir() -> Result<PathBuf, String> {
        let base = directories::BaseDirs::new()
            .map(|d| {
                d.config_dir()
                    .join("MiraNovel")
                    .join("lektorat")
                    .join("user-dict")
            })
            .unwrap_or_else(|| std::env::temp_dir().join("miranovel-user-dict"));
        if fs::create_dir_all(&base).is_err() {
            let fallback = std::env::temp_dir().join("miranovel-user-dict");
            fs::create_dir_all(&fallback).map_err(|e| e.to_string())?;
            return Ok(fallback);
        }
        Ok(base)
    }

    pub fn user_dict_path(lang: &str) -> Result<PathBuf, String> {
        let safe_lang = if lang.trim().is_empty() {
            "de-DE"
        } else {
            lang.trim()
        };
        Ok(Self::user_dict_dir()?.join(format!("{}.txt", safe_lang)))
    }

    pub fn project_dict_path(project_dir: &Path) -> PathBuf {
        project_dir.join("lektorat").join("project-dict.txt")
    }

    pub fn read_words(path: &Path) -> Vec<String> {
        if !path.exists() {
            return Vec::new();
        }
        match fs::read_to_string(path) {
            Ok(content) => content
                .lines()
                .map(|l| l.trim().to_string())
                .filter(|l| !l.is_empty() && !l.starts_with('#'))
                .collect(),
            Err(_) => Vec::new(),
        }
    }

    pub fn add_word(path: &Path, word: &str) -> Result<(), String> {
        let trimmed = word.trim();
        if trimmed.is_empty() {
            return Ok(());
        }
        let mut words = Self::read_words(path);
        if !words.iter().any(|w| w.eq_ignore_ascii_case(trimmed)) {
            words.push(trimmed.to_string());
            words.sort();
            if let Some(parent) = path.parent() {
                fs::create_dir_all(parent).map_err(|e| e.to_string())?;
            }
            fs::write(path, words.join("\n")).map_err(|e| e.to_string())?;
        }
        Ok(())
    }

    pub fn remove_word(path: &Path, word: &str) -> Result<(), String> {
        let trimmed = word.trim();
        let mut words = Self::read_words(path);
        words.retain(|w| !w.eq_ignore_ascii_case(trimmed));
        if let Some(parent) = path.parent() {
            fs::create_dir_all(parent).map_err(|e| e.to_string())?;
        }
        fs::write(path, words.join("\n")).map_err(|e| e.to_string())?;
        Ok(())
    }
}
