use std::fs;
use std::path::PathBuf;

pub struct DictLoader;

impl DictLoader {
    pub fn find_dictionary_dir(lang: &str) -> Option<PathBuf> {
        let normalized = Self::normalize_lang(lang);
        let short_code = if normalized.starts_with("de") {
            "de"
        } else if normalized.starts_with("tr") {
            "tr"
        } else if normalized.starts_with("en") {
            "en"
        } else {
            &normalized
        };

        let candidates = [
            PathBuf::from("resources/dict").join(short_code),
            PathBuf::from("src-tauri/resources/dict").join(short_code),
            PathBuf::from("../src-tauri/resources/dict").join(short_code),
            PathBuf::from("resources/dictionaries").join(&normalized),
            PathBuf::from("src-tauri/resources/dictionaries").join(&normalized),
            PathBuf::from("../src-tauri/resources/dictionaries").join(&normalized),
        ];

        for c in &candidates {
            if c.exists() && c.is_dir() {
                return Some(c.clone());
            }
        }

        if let Ok(exe) = std::env::current_exe()
            && let Some(parent) = exe.parent()
        {
            let p_dict1 = parent.join("resources").join("dict").join(short_code);
            if p_dict1.exists() {
                return Some(p_dict1);
            }
            let p_dict2 = parent.join("dict").join(short_code);
            if p_dict2.exists() {
                return Some(p_dict2);
            }
            let p1 = parent
                .join("resources")
                .join("dictionaries")
                .join(&normalized);
            if p1.exists() {
                return Some(p1);
            }
            let p2 = parent.join("dictionaries").join(&normalized);
            if p2.exists() {
                return Some(p2);
            }
        }

        None
    }

    pub fn load_dictionary_strings(lang: &str) -> Result<(String, String), String> {
        let dir = Self::find_dictionary_dir(lang)
            .ok_or_else(|| format!("Kein Wörterbuchverzeichnis gefunden für Sprache '{}'", lang))?;

        let (aff_name, dic_name) = Self::file_names_for_lang(lang);
        let aff_path = dir.join(&aff_name);
        let dic_path = dir.join(&dic_name);

        if !aff_path.exists() {
            return Err(format!(
                "Affix-Datei nicht gefunden: {}",
                aff_path.display()
            ));
        }
        if !dic_path.exists() {
            return Err(format!(
                "Wörterbuch-Datei nicht gefunden: {}",
                dic_path.display()
            ));
        }

        let aff_content = fs::read_to_string(&aff_path)
            .map_err(|e| format!("Fehler beim Lesen von {}: {}", aff_path.display(), e))?;
        let dic_content = fs::read_to_string(&dic_path)
            .map_err(|e| format!("Fehler beim Lesen von {}: {}", dic_path.display(), e))?;

        Ok((aff_content, dic_content))
    }

    pub fn normalize_lang(lang: &str) -> String {
        let trimmed = lang.trim();
        let lower = trimmed.to_lowercase();
        if lower.starts_with("de") {
            "de-DE".to_string()
        } else if lower.starts_with("en") {
            "en-US".to_string()
        } else if lower.starts_with("tr") {
            "tr-TR".to_string()
        } else {
            trimmed.to_string()
        }
    }

    fn file_names_for_lang(lang: &str) -> (String, String) {
        let norm = Self::normalize_lang(lang);
        match norm.as_str() {
            "de-DE" => ("de_DE.aff".into(), "de_DE.dic".into()),
            "en-US" => ("en_US.aff".into(), "en_US.dic".into()),
            "tr-TR" => ("tr_TR.aff".into(), "tr_TR.dic".into()),
            _ => (format!("{}.aff", norm), format!("{}.dic", norm)),
        }
    }
}
