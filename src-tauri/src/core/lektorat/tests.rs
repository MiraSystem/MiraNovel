#[cfg(test)]
mod tests {
    use crate::core::lektorat::models::{AnalyzeBlock, AnalyzeChecks, AnalyzeRequest};
    use crate::core::lektorat::service::LektoratService;
    use crate::core::lektorat::tokenizer::Tokenizer;
    use crate::core::lektorat::zspell_provider::ZspellProvider;
    use std::collections::HashSet;

    #[test]
    fn test_tokenizer_and_utf16_offsets() {
        let text = "Hallo Welt! Äpfel und Bücher. Şafak ve ılık.";
        let tokens = Tokenizer::tokenize(text);
        let words: Vec<&str> = tokens.iter().map(|t| t.word).collect();
        assert_eq!(
            words,
            vec![
                "Hallo", "Welt", "Äpfel", "und", "Bücher", "Şafak", "ve", "ılık"
            ]
        );

        // Prüfe UTF-16 Offsets
        for t in &tokens {
            let slice: String = text
                .encode_utf16()
                .skip(t.utf16_start)
                .take(t.utf16_end - t.utf16_start)
                .map(|u| {
                    char::decode_utf16(std::iter::once(u))
                        .next()
                        .unwrap()
                        .unwrap_or('?')
                })
                .collect();
            assert_eq!(slice, t.word);
        }
    }

    #[test]
    fn test_zspell_german_checks() {
        let dict = ZspellProvider::get_or_load_dictionary("de-DE").expect("de-DE dict");
        let custom = HashSet::new();
        let codex = HashSet::new();

        assert!(ZspellProvider::check_word_with_dict(
            &dict, "de-DE", "Haus", &custom, &codex
        ));
        assert!(ZspellProvider::check_word_with_dict(
            &dict, "de-DE", "Bücher", &custom, &codex
        ));
        assert!(ZspellProvider::check_word_with_dict(
            &dict, "de-DE", "Straße", &custom, &codex
        ));
        assert!(!ZspellProvider::check_word_with_dict(
            &dict, "de-DE", "Huas", &custom, &codex
        ));
        assert!(!ZspellProvider::check_word_with_dict(
            &dict, "de-DE", "Büecher", &custom, &codex
        ));
    }

    #[test]
    fn test_zspell_english_and_turkish_checks() {
        let dict_en = ZspellProvider::get_or_load_dictionary("en-US").expect("en-US dict");
        let dict_tr = ZspellProvider::get_or_load_dictionary("tr-TR").expect("tr-TR dict");
        let custom = HashSet::new();
        let codex = HashSet::new();

        assert!(ZspellProvider::check_word_with_dict(
            &dict_en, "en-US", "Hello", &custom, &codex
        ));
        assert!(ZspellProvider::check_word_with_dict(
            &dict_en, "en-US", "world", &custom, &codex
        ));
        assert!(!ZspellProvider::check_word_with_dict(
            &dict_en, "en-US", "hlelo", &custom, &codex
        ));

        assert!(ZspellProvider::check_word_with_dict(
            &dict_tr, "tr-TR", "kitap", &custom, &codex
        ));
        assert!(ZspellProvider::check_word_with_dict(
            &dict_tr, "tr-TR", "evler", &custom, &codex
        ));
        assert!(ZspellProvider::check_word_with_dict(
            &dict_tr, "tr-TR", "çoban", &custom, &codex
        ));
        assert!(ZspellProvider::check_word_with_dict(
            &dict_tr, "tr-TR", "şafak", &custom, &codex
        ));
        assert!(ZspellProvider::check_word_with_dict(
            &dict_tr, "tr-TR", "ılık", &custom, &codex
        ));
        assert!(!ZspellProvider::check_word_with_dict(
            &dict_tr, "tr-TR", "ktiap", &custom, &codex
        ));
    }

    #[test]
    fn test_custom_words_and_codex_names() {
        let dict = ZspellProvider::get_or_load_dictionary("de-DE").expect("de-DE dict");
        let mut custom = HashSet::new();
        let mut codex = HashSet::new();

        let unknown_word = "Unbekannto";
        assert!(!ZspellProvider::check_word_with_dict(
            &dict,
            "de-DE",
            unknown_word,
            &custom,
            &codex
        ));

        custom.insert(unknown_word.to_string());
        assert!(ZspellProvider::check_word_with_dict(
            &dict,
            "de-DE",
            unknown_word,
            &custom,
            &codex
        ));

        let character_name = "Eldarion";
        assert!(!ZspellProvider::check_word_with_dict(
            &dict,
            "de-DE",
            character_name,
            &custom,
            &codex
        ));
        codex.insert(character_name.to_string());
        assert!(ZspellProvider::check_word_with_dict(
            &dict,
            "de-DE",
            character_name,
            &custom,
            &codex
        ));
    }

    #[test]
    fn test_analyze_spelling_integration() {
        let req = AnalyzeRequest {
            request_id: "req-spell-1".into(),
            document_id: "doc-1".into(),
            blocks: vec![AnalyzeBlock {
                block_id: "b1".into(),
                version: 1,
                text: "Das Huas steht im Garten.".into(),
            }],
            language: "de-DE".into(),
            checks: AnalyzeChecks {
                spelling: true,
                grammar: false,
                style: false,
            },
            project_dir: None,
        };

        let res = LektoratService::analyze(&req).expect("analyze success");
        assert_eq!(res.issues.len(), 1);
        let issue = &res.issues[0];
        assert_eq!(issue.start, 4);
        assert_eq!(issue.end, 8);
        assert!(issue.message.contains("Huas"));
    }

    // ---------------------------------------------------------------------------
    // Phase 5: Grammatik-/Punktuation-Regeln (deterministisch, ohne KI)
    // ---------------------------------------------------------------------------

    mod grammar {
        use crate::core::lektorat::engine::LektoratEngine;
        use crate::core::lektorat::grammar::GrammarEngine;

        #[test]
        fn repeated_punctuation_positive() {
            let issues = GrammarEngine::analyze_block("b1", 1, "Er rannte zur Tür!! Sie öffnete.");
            assert_eq!(issues.len(), 1, "ein Doppel-! soll erkannt werden");
            assert_eq!(
                issues[0].rule_id.as_deref(),
                Some("grammar.repeated_punctuation")
            );
            // Duplikat beginnt beim zweiten '!' (utf16-Offset 18) bis 19.
            assert_eq!((issues[0].start, issues[0].end), (18, 19));
        }

        #[test]
        fn repeated_punctuation_negative() {
            let ok = "Sie rief: „Hilfe!“ Warum? Halt.";
            let single = "Ein Satz. Noch einer! Wieder?";
            let ellipsis = "Wir sahen... nichts.";
            let comma_ok = "Ja, nein, vielleicht.";
            for t in [ok, single, ellipsis, comma_ok] {
                let issues = GrammarEngine::analyze_block("b1", 1, t);
                assert!(
                    issues
                        .iter()
                        .all(|i| i.rule_id.as_deref() != Some("grammar.repeated_punctuation")),
                    "keine Pseudo-Fehler in '{t}': {:?}",
                    issues
                );
            }
        }

        #[test]
        fn repeated_punctuation_tripple_run() {
            let issues = GrammarEngine::analyze_block("b1", 1, "Warum??? Nunsowas.");
            assert_eq!(issues.len(), 1, "??? ergibt ein Issue ✔");
        }

        #[test]
        fn duplicate_word_positive_and_unicode() {
            let issues = GrammarEngine::analyze_block("b1", 1, "Sie ging und und sprach.");
            assert_eq!(issues.len(), 1);
            assert_eq!(issues[0].rule_id.as_deref(), Some("grammar.duplicate_word"));
            assert!(issues[0].message.contains("und"));
            assert!(issues[0].suggestions.iter().any(|s| s.replacement == "und"));

            let cs = GrammarEngine::analyze_block("b1", 1, "Der Haus Haus steht.");
            assert_eq!(cs.len(), 1);
        }

        #[test]
        fn duplicate_word_negative() {
            // Groß-/Kleinschreibung am Satzanfang: kein Duplikat-Fehler, wenn Wort endet.
            let ok = "Sie sprach. Sie ging.";
            let exception = "Er hat es, hat er?";
            let single = "Wir sahen das Licht.";
            for t in [ok, exception, single] {
                let issues = GrammarEngine::analyze_block("b1", 1, t);
                assert!(
                    issues
                        .iter()
                        .all(|i| i.rule_id.as_deref() != Some("grammar.duplicate_word")),
                    "False-Positiv in '{t}': {:?}",
                    issues
                );
            }
        }

        #[test]
        fn space_before_punctuation_positive() {
            let t = "Er sagte , nichts .";
            let issues = GrammarEngine::analyze_block("b1", 1, t);
            assert_eq!(issues.len(), 2);
            assert!(
                issues
                    .iter()
                    .all(|i| i.rule_id.as_deref() == Some("punctuation.space_before_punctuation"))
            );
        }

        #[test]
        fn space_before_punctuation_negative() {
            let ok = "Korrekt: a, b, c. Fertig!";
            let issues = GrammarEngine::analyze_block("b1", 1, ok);
            assert!(issues.is_empty(), "False-Positive: {:?}", issues);
        }

        #[test]
        fn utf16_offsets_with_umlauts() {
            // 'Ä' zählt als F invokevirtual' = 1 UTF-16-Einheit, `ß` ebenso.
            let t = "Sie Äßte und und ging!";
            let issues = GrammarEngine::analyze_block("b1", 1, t);
            let dwo = issues
                .iter()
                .find(|i| i.rule_id.as_deref() == Some("grammar.duplicate_word"))
                .expect("dup");
            // "und und" startet bei UTF-16-Index ab Textbeginn:
            // "Sie Äßte " → 'S'0 'i'1 'e'2 ' '3 'Ä'4 'ß'5 't'6 'e'7 ' '8 → 9
            assert_eq!(
                dwo.start, 9,
                "utf16 offset 'und und' zweites und bei 13, Spanne ab erstem bei 9"
            );
            assert_eq!(dwo.end, 16);
        }

        #[test]
        fn style_engine_unchanged_regression() {
            // Regressionsschutz: Stil-Schecks laufen weiter (Füllwort).
            let issues =
                LektoratEngine::analyze_block("b1", 1, "Eigentlich war es sozusagen okay.");
            assert!(
                issues
                    .iter()
                    .any(|i| i.rule_id.as_deref() == Some("style.filler"))
            );
        }
    }

    #[test]
    fn analyze_grammar_integration() {
        use crate::core::lektorat::models::{EngineState, IssueCategory};

        let req = AnalyzeRequest {
            request_id: "req-gram-1".into(),
            document_id: "doc-1".into(),
            blocks: vec![AnalyzeBlock {
                block_id: "b1".into(),
                version: 1,
                text: "Er ging und und rannte!!".into(),
            }],
            language: "de-DE".into(),
            checks: AnalyzeChecks {
                spelling: false,
                grammar: true,
                style: false,
            },
            project_dir: None,
        };

        let res = LektoratService::analyze(&req).expect("analyze success");
        assert_eq!(res.engines.grammar, EngineState::Ok);
        assert_eq!(res.engines.style, EngineState::Disabled);
        assert!(
            res.issues.len() >= 2,
            "dup word + repeated punct müssen beide auftreten: {:?}",
            res.issues
        );
        assert!(
            res.issues
                .iter()
                .any(|i| i.category == IssueCategory::Grammar)
        );
    }

    // ---------------------------------------------------------------------------
    // Phase 4: Echte Cancellation
    // ---------------------------------------------------------------------------

    #[test]
    fn analyze_respects_cancellation() {
        use crate::core::lektorat::cancellation::Cancellation;
        use crate::core::lektorat::error::LektoratErrorCode;

        let req = AnalyzeRequest {
            request_id: "req-cancel-1".into(),
            document_id: "doc-1".into(),
            blocks: vec![AnalyzeBlock {
                block_id: "b1".into(),
                version: 1,
                text: "Das Huas.".into(),
            }],
            language: "de-DE".into(),
            checks: AnalyzeChecks {
                spelling: true,
                grammar: false,
                style: false,
            },
            project_dir: None,
        };

        Cancellation::cancel("req-cancel-1");
        let res = LektoratService::analyze(&req);
        let err = res.expect_err("cancelled request muss fehlschlagen");
        assert_eq!(err.code, LektoratErrorCode::RequestCancelled.as_str());

        // Flag konsumiert → erneuter Run läuft normal durch.
        let res2 = LektoratService::analyze(&req).expect("second run success");
        assert_eq!(res2.issues.len(), 1);
    }
}
