use super::models::{IssueCategory, IssueSource, LektoratIssue, Severity};

pub struct LektoratEngine;

impl LektoratEngine {
    pub fn analyze_block(block_id: &str, block_version: u64, text: &str) -> Vec<LektoratIssue> {
        let mut issues: Vec<LektoratIssue> = Vec::new();

        let fillers = [
            "eigentlich",
            "irgendwie",
            "gewissermaßen",
            "sozusagen",
            "grundsätzlich",
        ];

        let lower = text.to_lowercase();
        let char_offsets: Vec<usize> = text
            .char_indices()
            .scan(0, |utf16, (_, ch)| {
                let start = *utf16;
                *utf16 += ch.len_utf16();
                Some(start)
            })
            .collect();
        let total_utf16 = text.encode_utf16().count();

        let byte_to_utf16 = |byte_idx: usize| -> usize {
            for (char_idx, (b_idx, _)) in text.char_indices().enumerate() {
                if b_idx == byte_idx {
                    return char_offsets[char_idx];
                }
            }
            total_utf16
        };

        for filler in &fillers {
            let mut start = 0;
            let f_lower = filler.to_lowercase();
            while let Some(idx) = lower[start..].find(&f_lower) {
                let abs_start = start + idx;
                let abs_end = abs_start + filler.len();

                let before_ok =
                    abs_start == 0 || !lower.as_bytes()[abs_start - 1].is_ascii_alphabetic();
                let after_ok =
                    abs_end >= lower.len() || !lower.as_bytes()[abs_end].is_ascii_alphabetic();

                if before_ok && after_ok {
                    let start_u16 = byte_to_utf16(abs_start);
                    let end_u16 = byte_to_utf16(abs_end);

                    issues.push(LektoratIssue {
                        id: format!("style-filler-{}-{}-{}", block_id, start_u16, end_u16),
                        fingerprint: format!("style:filler:{}", filler),
                        category: IssueCategory::Style,
                        severity: Severity::Hint,
                        source: IssueSource::Style,
                        rule_id: Some("style.filler".to_string()),
                        message: format!("Füllwort „{}“ – prüfe, ob es entbehrlich ist.", filler),
                        block_id: block_id.to_string(),
                        block_version,
                        start: start_u16,
                        end: end_u16,
                        suggestions: vec![],
                    });
                }
                start = abs_end;
            }
        }

        // Sehr lange Sätze (heuristisch)
        let mut sentence_start_byte = 0;
        for part in text.split_inclusive(['.', '!', '?']) {
            let sentence_end_byte = sentence_start_byte + part.len();
            let trimmed = part.trim();
            let word_count = trimmed.split_whitespace().count();

            if word_count > 35 {
                let start_u16 = byte_to_utf16(sentence_start_byte);
                let end_u16 = byte_to_utf16(sentence_end_byte);

                issues.push(LektoratIssue {
                    id: format!("style-long-sentence-{}-{}-{}", block_id, start_u16, end_u16),
                    fingerprint: format!("style:long_sentence:{}_{}", block_id, start_u16),
                    category: IssueCategory::Style,
                    severity: Severity::Hint,
                    source: IssueSource::Style,
                    rule_id: Some("style.sentence_length".to_string()),
                    message: format!(
                        "Sehr langer Satz ({} Wörter). Erwäge eine Aufteilung.",
                        word_count
                    ),
                    block_id: block_id.to_string(),
                    block_version,
                    start: start_u16,
                    end: end_u16,
                    suggestions: vec![],
                });
            }
            sentence_start_byte = sentence_end_byte;
        }

        issues
    }
}
