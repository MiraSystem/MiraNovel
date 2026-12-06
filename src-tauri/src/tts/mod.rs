pub mod audio;
pub mod commands;
pub mod models;
pub mod service;

pub use commands::*;
#[cfg(test)]
mod tests {
    use super::service::TtsService;

    #[test]
    fn test_split_sentences() {
        let text = "Hallo Welt! Wie geht es dir? Dies ist MiraNovel.";
        let sentences = TtsService::split_sentences(text);
        assert_eq!(sentences.len(), 3);
        assert_eq!(sentences[0], "Hallo Welt!");
        assert_eq!(sentences[1], "Wie geht es dir?");
        assert_eq!(sentences[2], "Dies ist MiraNovel.");
    }

    #[test]
    fn test_get_voices_contains_default_de_en_tr() {
        let service = TtsService::new();
        let voices = service.get_voices();
        assert!(voices.iter().any(|v| v.language == "de"));
        assert!(voices.iter().any(|v| v.language == "en"));
        assert!(voices.iter().any(|v| v.language == "tr"));
    }
}
