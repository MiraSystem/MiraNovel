//! Deterministische Grammatik- und Zeichensetzungsregeln (ohne KI).
//!
//! Nachweisbare Regeln gemäß Plan-Abschnitt 8:
//! - `grammar.repeated_punctuation` – doppelte Satzzeichen im Fließtext
//!   (`..`, `!!`, `?!`); `...` (3× `.`) bleibt zulässig.
//! - `grammar.duplicate_word` – unmittelbar wiederholtes Wort, Unicode- und
//!   Groß-/Kleinschreibungstolerant.
//! - `punctuation.space_before_punctuation` – Leerzeichen direkt vor
//!   Satzzeichen.
//!
//! Alle Positionen sind UTF-16-Offsets innerhalb des Blocks. Keine
//! Behauptungen über komplexe Grammatik (Kasus, Kongruenz, türkische
//! Morphologie) – das bleibt außerhalb dieses Moduls.

use super::models::{IssueCategory, IssueSource, LektoratIssue, LektoratSuggestion, Severity};

pub struct GrammarEngine;

/// Satzzeichen, deren Wiederholung bzw. Voranstellung von Leerzeichen
/// als Regelverstoß zählt.
const PUNCT: &[char] = &['.', '!', '?', ',', ';', ':'];

/// Ein utf16-Offset-Index über alle chars des Texts.
type CharIndex = Vec<(usize, usize, char)>; // (byte, utf16_start, char)

fn char_index(text: &str) -> (CharIndex, usize) {
    let mut idx = Vec::new();
    let mut u16off = 0usize;
    for (b, ch) in text.char_indices() {
        idx.push((b, u16off, ch));
        u16off += ch.len_utf16();
    }
    (idx, u16off)
}

/// Wörter, die wiederholt legitim sind; bewusst minimal gehalten, um keine
/// falschen Pauschalaussagen zu machen.
fn repeated_word_exception(w: &str) -> bool {
    matches!(
        w.to_lowercase().as_str(),
        "hat" | "hatte" | "ja" | "nein" | "oh"
    )
}

impl GrammarEngine {
    pub fn analyze_block(block_id: &str, block_version: u64, text: &str) -> Vec<LektoratIssue> {
        let mut issues = Vec::new();
        issues.extend(Self::repeated_punctuation(block_id, block_version, text));
        issues.extend(Self::duplicate_word(block_id, block_version, text));
        issues.extend(Self::space_before_punctuation(
            block_id,
            block_version,
            text,
        ));
        issues
    }

    #[allow(clippy::too_many_arguments)]
    fn issue(
        block_id: &str,
        block_version: u64,
        rule: &str,
        category: IssueCategory,
        severity: Severity,
        message: String,
        start: usize,
        end: usize,
        suggestion: Option<&str>,
    ) -> LektoratIssue {
        LektoratIssue {
            id: format!("{}-{}-{}", rule, block_id, start),
            fingerprint: format!("{}:{}:{}:{}", rule, block_id, start, end),
            category,
            severity,
            source: IssueSource::RuleEngine,
            rule_id: Some(rule.to_string()),
            message,
            block_id: block_id.to_string(),
            block_version,
            start,
            end,
            suggestions: suggestion
                .map(|s| {
                    vec![LektoratSuggestion {
                        replacement: s.to_string(),
                        explanation: None,
                    }]
                })
                .unwrap_or_default(),
        }
    }

    fn repeated_punctuation(block_id: &str, block_version: u64, text: &str) -> Vec<LektoratIssue> {
        let (idx, total_u16) = char_index(text);
        let b2u = |bi: usize| -> usize {
            for (b, u, _) in &idx {
                if *b == bi {
                    return *u;
                }
            }
            total_u16
        };

        let mut issues = Vec::new();
        let mut i = 0;
        while i < idx.len() {
            let ch = idx[i].2;
            if !PUNCT.contains(&ch) {
                i += 1;
                continue;
            }
            let start = i;
            while i < idx.len() && idx[i].2 == ch {
                i += 1;
            }
            let run_len = i - start;
            let is_ellipsis = ch == '.' && run_len == 3;
            if run_len >= 2 && !is_ellipsis {
                // Duplikate beginnen beim 2. Zeichen des Laufs.
                let start_u16 = b2u(idx[start + 1].0);
                let end_byte = idx[i - 1].0 + idx[i - 1].2.len_utf8();
                let end_u16 = if end_byte == text.len() {
                    total_u16
                } else {
                    b2u(end_byte)
                };
                let duplicates = ch.to_string().repeat(run_len - 1);
                issues.push(Self::issue(
                    block_id,
                    block_version,
                    "grammar.repeated_punctuation",
                    IssueCategory::Grammar,
                    Severity::Warning,
                    format!("Wiederholte Satzzeichen „{}“.", duplicates),
                    start_u16,
                    end_u16,
                    Some(""),
                ));
            }
        }
        issues
    }

    fn duplicate_word(block_id: &str, block_version: u64, text: &str) -> Vec<LektoratIssue> {
        let (idx, total_u16) = char_index(text);
        let b2u = |bi: usize| -> usize {
            for (b, u, _c) in &idx {
                if *b == bi {
                    return *u;
                }
            }
            total_u16
        };

        let mut issues = Vec::new();
        let mut prev: Option<(usize, usize, String)> = None; // (byte_start, byte_end, lower)
        let mut i = 0;
        while i < idx.len() {
            let (b, _u, ch) = idx[i];
            if ch.is_alphabetic() {
                let start_byte = b;
                let start_i = i;
                while i < idx.len() && idx[i].2.is_alphabetic() {
                    i += 1;
                }
                let end_byte = if i < idx.len() { idx[i].0 } else { text.len() };
                let word = &text[start_byte..end_byte];
                let lower = word.to_lowercase();
                if let Some((ps, pe, plow)) = &prev
                    && *plow == lower
                    && pe == &start_byte
                    && !repeated_word_exception(&lower)
                {
                    issues.push(Self::issue(
                        block_id,
                        block_version,
                        "grammar.duplicate_word",
                        IssueCategory::Grammar,
                        Severity::Warning,
                        format!("Doppeltes Wort: „{} {}“.", plow, word),
                        b2u(*ps),
                        b2u(end_byte),
                        Some(word),
                    ));
                }
                prev = Some((start_byte, end_byte, lower));
                let _ = start_i;
            } else {
                i += 1;
            }
        }
        issues
    }

    fn space_before_punctuation(
        block_id: &str,
        block_version: u64,
        text: &str,
    ) -> Vec<LektoratIssue> {
        let (idx, _) = char_index(text);
        let mut issues = Vec::new();

        for w in idx.windows(2) {
            let (b, u, ch) = (w[0].0, w[0].1, w[0].2);
            let (_, _, next) = (w[1].0, w[1].1, w[1].2);
            if ch.is_whitespace() && PUNCT.contains(&next) {
                issues.push(Self::issue(
                    block_id,
                    block_version,
                    "punctuation.space_before_punctuation",
                    IssueCategory::Punctuation,
                    Severity::Warning,
                    "Leerzeichen vor Satzzeichen entfernen.".to_string(),
                    u,
                    w[1].1,
                    Some(""),
                ));
                let _ = b;
            }
        }
        issues
    }
}
