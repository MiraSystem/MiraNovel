use super::dilek::lookup_dilek;
use super::english::lookup_english;
use super::german::lookup_german;
use super::models::{DictionaryInfo, DictionaryLookupResult};

pub struct DictionaryEngine;

impl DictionaryEngine {
    pub fn normalize_language_code(lang: &str) -> String {
        let trimmed = lang.trim();
        let lower = trimmed.to_lowercase();
        if lower.starts_with("tr") {
            "tr-TR".to_string()
        } else if lower.starts_with("de") {
            "de-DE".to_string()
        } else if lower.starts_with("en") {
            if lower.contains("gb") || lower.contains("uk") {
                "en-GB".to_string()
            } else {
                "en-US".to_string()
            }
        } else if lower.starts_with("fr") {
            "fr-FR".to_string()
        } else if lower.starts_with("es") {
            "es-ES".to_string()
        } else if lower.starts_with("it") {
            "it-IT".to_string()
        } else if lower.starts_with("nl") {
            "nl-NL".to_string()
        } else if lower.starts_with("pl") {
            "pl-PL".to_string()
        } else if lower.starts_with("pt") {
            "pt-BR".to_string()
        } else {
            trimmed.to_string()
        }
    }

    pub fn get_info(lang: &str) -> DictionaryInfo {
        let normalized = Self::normalize_language_code(lang);
        match normalized.as_str() {
            "tr-TR" => DictionaryInfo {
                language: "tr-TR".into(),
                language_label: "Türkçe (tr-TR)".into(),
                dictionary_name: "Dilek Türkçe Sözlük".into(),
                installed: true,
                description: "Lokales Dilek-Wörterbuch mit Bedeutungen, Wortarten, Beispielsätzen, Herkunft und Redewendungen.".into(),
            },
            "de-DE" => DictionaryInfo {
                language: "de-DE".into(),
                language_label: "Deutsch (de-DE)".into(),
                dictionary_name: "Deutsches Wörterbuch (MiraNovel)".into(),
                installed: true,
                description: "Integriertes deutsches Wörterbuch mit Bedeutungen, Beispielen, Wortarten und Herkunft.".into(),
            },
            "en-US" | "en-GB" => DictionaryInfo {
                language: normalized.clone(),
                language_label: if normalized == "en-GB" { "English (en-GB)".into() } else { "English (en-US)".into() },
                dictionary_name: "English Lexicon & Thesaurus".into(),
                installed: true,
                description: "Built-in English dictionary with definitions, parts of speech, examples, and etymology.".into(),
            },
            other => {
                let label = Self::language_display_name(other);
                DictionaryInfo {
                    language: other.to_string(),
                    language_label: label.clone(),
                    dictionary_name: format!("Wörterbuch ({})", label),
                    installed: false,
                    description: format!("Für die Projektsprache '{}' ist derzeit kein Wörterbuch installiert.", label),
                }
            }
        }
    }

    fn language_display_name(code: &str) -> String {
        match code {
            "fr-FR" => "Français (fr-FR)".into(),
            "es-ES" => "Español (es-ES)".into(),
            "it-IT" => "Italiano (it-IT)".into(),
            "nl-NL" => "Nederlands (nl-NL)".into(),
            "pl-PL" => "Polski (pl-PL)".into(),
            "pt-BR" => "Português (pt-BR)".into(),
            other => other.to_string(),
        }
    }

    pub fn lookup(lang: &str, query: &str) -> DictionaryLookupResult {
        let trimmed = query.trim();
        let info = Self::get_info(lang);

        if !info.installed {
            return DictionaryLookupResult {
                found: false,
                query: trimmed.to_string(),
                language: info.language,
                dictionary_name: info.dictionary_name,
                entries: Vec::new(),
                message: Some(format!(
                    "Für die Projektsprache '{}' ist derzeit kein Wörterbuch installiert.",
                    info.language_label
                )),
            };
        }

        if trimmed.is_empty() {
            return DictionaryLookupResult {
                found: false,
                query: "".into(),
                language: info.language,
                dictionary_name: info.dictionary_name,
                entries: Vec::new(),
                message: Some("Bitte gib ein Wort zum Nachschlagen ein.".into()),
            };
        }

        let normalized_lang = Self::normalize_language_code(lang);
        let found_entries = match normalized_lang.as_str() {
            "tr-TR" => lookup_dilek(trimmed),
            "de-DE" => lookup_german(trimmed),
            "en-US" | "en-GB" => lookup_english(trimmed),
            _ => None,
        };

        if let Some(entries) = found_entries {
            DictionaryLookupResult {
                found: true,
                query: trimmed.to_string(),
                language: info.language,
                dictionary_name: info.dictionary_name,
                entries,
                message: None,
            }
        } else {
            let dict_name = info.dictionary_name;
            DictionaryLookupResult {
                found: false,
                query: trimmed.to_string(),
                language: info.language,
                dictionary_name: dict_name.clone(),
                entries: Vec::new(),
                message: Some(format!(
                    "Kein Eintrag für „{}“ im {} gefunden.",
                    trimmed, dict_name
                )),
            }
        }
    }
}
