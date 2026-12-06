#[cfg(test)]
mod tests {
    use crate::core::dictionary::{DictionaryEngine, tr_to_lower};

    #[test]
    fn test_turkish_character_lowercasing() {
        assert_eq!(tr_to_lower("İSTANBUL"), "istanbul");
        assert_eq!(tr_to_lower("IŞIK"), "ışık");
        assert_eq!(tr_to_lower("DİLEK"), "dilek");
    }

    #[test]
    fn test_dilek_dictionary_lookup() {
        let res = DictionaryEngine::lookup("tr-TR", "dilek");
        assert!(res.found);
        assert_eq!(res.dictionary_name, "Dilek Türkçe Sözlük");
        assert!(!res.entries.is_empty());
        assert_eq!(res.entries[0].word, "dilek");
        assert!(!res.entries[0].meanings.is_empty());

        // Inflected form
        let res_plural = DictionaryEngine::lookup("tr", "kitaplar");
        assert!(res_plural.found);
        assert_eq!(res_plural.entries[0].word, "kitap");

        // Test hayat lookup
        let res_hayat = DictionaryEngine::lookup("tr-TR", "hayat");
        assert!(
            res_hayat.found,
            "hayat should be found in dilek_tr.db: {:?}",
            res_hayat.message
        );
        assert_eq!(res_hayat.entries[0].word, "hayat");
        assert_eq!(
            res_hayat.entries[0].etymology.as_deref(),
            Some("Arapça ḥayāt")
        );
    }

    #[test]
    fn test_german_dictionary_lookup() {
        let res = DictionaryEngine::lookup("de-DE", "Buch");
        assert!(res.found);
        assert_eq!(res.entries[0].word, "Buch");
        assert!(res.entries[0].etymology.is_some());
        assert!(!res.entries[0].idioms.is_empty());
    }

    #[test]
    fn test_english_dictionary_lookup() {
        let res = DictionaryEngine::lookup("en-US", "write");
        assert!(res.found);
        assert_eq!(res.entries[0].word, "write");
    }

    #[test]
    fn test_uninstalled_language_returns_friendly_message() {
        let info = DictionaryEngine::get_info("fr-FR");
        assert!(!info.installed);

        let res = DictionaryEngine::lookup("fr-FR", "bonjour");
        assert!(!res.found);
        assert!(res.message.unwrap().contains("kein Wörterbuch installiert"));
    }
}
