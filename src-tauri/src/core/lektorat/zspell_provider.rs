use super::dict_loader::DictLoader;
use super::tokenizer::{TokenSpan, Tokenizer};
use std::collections::{HashMap, HashSet};
use std::sync::{Arc, Mutex, OnceLock};
use zspell::Dictionary;

static DICT_CACHE: OnceLock<Mutex<HashMap<String, Arc<Dictionary>>>> = OnceLock::new();

fn get_cache() -> &'static Mutex<HashMap<String, Arc<Dictionary>>> {
    DICT_CACHE.get_or_init(|| Mutex::new(HashMap::new()))
}

pub struct ZspellProvider;

impl ZspellProvider {
    pub fn get_or_load_dictionary(lang: &str) -> Result<Arc<Dictionary>, String> {
        let normalized = DictLoader::normalize_lang(lang);
        let cache = get_cache();

        if let Ok(guard) = cache.lock()
            && let Some(dict) = guard.get(&normalized)
        {
            return Ok(dict.clone());
        }

        let (aff_content, dic_content) = DictLoader::load_dictionary_strings(&normalized)?;
        let dict = zspell::builder()
            .config_str(&aff_content)
            .dict_str(&dic_content)
            .build()
            .map_err(|e| {
                format!(
                    "Fehler beim Erstellen des Wörterbuchs für {}: {}",
                    normalized, e
                )
            })?;

        let arc_dict = Arc::new(dict);

        if let Ok(mut guard) = cache.lock() {
            guard.insert(normalized, arc_dict.clone());
        }

        Ok(arc_dict)
    }

    pub fn is_language_available(lang: &str) -> bool {
        DictLoader::find_dictionary_dir(lang).is_some()
    }

    pub fn check_word_with_dict(
        dict: &Dictionary,
        lang: &str,
        word: &str,
        custom_words: &HashSet<String>,
        codex_names: &HashSet<String>,
    ) -> bool {
        if custom_words.contains(word) || codex_names.contains(word) {
            return true;
        }

        let lower = word.to_lowercase();
        if custom_words.contains(&lower) || codex_names.contains(&lower) {
            return true;
        }

        if dict.check_word(word) {
            return true;
        }

        if lang.starts_with("tr") {
            let tr_lower: String = word
                .chars()
                .map(|c| match c {
                    'I' => 'ı',
                    'İ' => 'i',
                    other => other.to_lowercase().next().unwrap_or(other),
                })
                .collect();
            if dict.check_word(&tr_lower) {
                return true;
            }
        }

        if word.contains('-') {
            let parts: Vec<&str> = word.split('-').filter(|p| !p.is_empty()).collect();
            if !parts.is_empty()
                && parts.iter().all(|part| {
                    Self::check_word_with_dict(dict, lang, part, custom_words, codex_names)
                })
            {
                return true;
            }
        }

        false
    }

    pub fn check_text<'a>(
        dict: &Dictionary,
        lang: &str,
        text: &'a str,
        custom_words: &HashSet<String>,
        codex_names: &HashSet<String>,
    ) -> Vec<TokenSpan<'a>> {
        let tokens = Tokenizer::tokenize(text);
        let mut errors = Vec::new();

        for token in tokens {
            if !Self::check_word_with_dict(dict, lang, token.word, custom_words, codex_names) {
                errors.push(token);
            }
        }

        errors
    }
}
