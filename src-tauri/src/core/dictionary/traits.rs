use crate::core::dictionary::dilek::lookup_dilek;
use crate::core::dictionary::english::lookup_english;
use crate::core::dictionary::german::lookup_german;
use crate::core::lektorat::zspell_provider::ZspellProvider;
use std::collections::HashSet;

/// Trait für ein einheitliches Sprachwörterbuch (Thesaurus, Bedeutungen, Rechtschreibprüfung)
pub trait LanguageDictionary: Send + Sync {
    fn language_code(&self) -> &str;
    fn synonyms(&self, word: &str) -> Vec<String>;
    fn check_spelling(&self, word: &str) -> bool;
    fn suggest_spelling(&self, word: &str) -> Vec<String>;
}

pub struct GenericLanguageDictionary {
    code: String,
}

impl GenericLanguageDictionary {
    pub fn new(code: impl Into<String>) -> Self {
        Self { code: code.into() }
    }
}

impl LanguageDictionary for GenericLanguageDictionary {
    fn language_code(&self) -> &str {
        &self.code
    }

    fn synonyms(&self, word: &str) -> Vec<String> {
        let code = self.code.to_lowercase();
        if code.starts_with("tr") {
            if let Some(entries) = lookup_dilek(word) {
                return entries.into_iter().flat_map(|e| e.synonyms).collect();
            }
        } else if code.starts_with("de") {
            if let Some(entries) = lookup_german(word) {
                return entries.into_iter().flat_map(|e| e.synonyms).collect();
            }
        } else if code.starts_with("en")
            && let Some(entries) = lookup_english(word)
        {
            return entries.into_iter().flat_map(|e| e.synonyms).collect();
        }
        Vec::new()
    }

    fn check_spelling(&self, word: &str) -> bool {
        match ZspellProvider::get_or_load_dictionary(&self.code) {
            Ok(dict) => {
                let empty_custom = HashSet::new();
                let empty_codex = HashSet::new();
                ZspellProvider::check_word_with_dict(
                    &dict,
                    &self.code,
                    word,
                    &empty_custom,
                    &empty_codex,
                )
            }
            Err(_) => true,
        }
    }

    fn suggest_spelling(&self, _word: &str) -> Vec<String> {
        // Zspell bietet schnelles check_word, Vorschläge können hier künftig erweitert werden
        Vec::new()
    }
}
