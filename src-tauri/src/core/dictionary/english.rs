use super::models::{DictionaryEntry, DictionaryMeaning};
use std::collections::HashMap;
use std::sync::OnceLock;

static ENGLISH_ENTRIES: OnceLock<HashMap<String, Vec<DictionaryEntry>>> = OnceLock::new();

pub fn en_stem_candidates(word: &str) -> Vec<String> {
    let lower = word.trim().to_lowercase();
    if lower.len() < 3 {
        return vec![lower];
    }

    let mut candidates = vec![lower.clone()];
    let suffixes = [
        "ingly", "edly", "ation", "ments", "ment", "ness", "ing", "ies", "ied", "ed", "es", "ly",
        "s",
    ];

    for suff in suffixes {
        if lower.ends_with(suff) && lower.len() > suff.len() + 2 {
            let stem = &lower[..lower.len() - suff.len()];
            candidates.push(stem.to_string());
            candidates.push(format!("{}e", stem));
            if suff == "ies" || suff == "ied" {
                candidates.push(format!("{}y", stem));
            }
        }
    }

    candidates.dedup();
    candidates
}

fn init_english_lexicon() -> HashMap<String, Vec<DictionaryEntry>> {
    let mut map: HashMap<String, Vec<DictionaryEntry>> = HashMap::new();

    let list = vec![
        DictionaryEntry {
            word: "book".into(),
            phonetic: Some("/bʊk/".into()),
            etymology: Some("Old English bōc, from Proto-Germanic *bōk- (beech)".into()),
            meanings: vec![
                DictionaryMeaning {
                    definition: "A written or printed work consisting of pages glued or sewn together along one side and bound in covers.".into(),
                    part_of_speech: Some("noun".into()),
                    examples: vec![
                        "She was completely absorbed in her book.".into(),
                        "The author spent three years writing this book.".into(),
                    ],
                    field_of_usage: Some("Literature / Publishing".into()),
                },
                DictionaryMeaning {
                    definition: "To reserve accommodation, a place, etc., or to buy a ticket in advance.".into(),
                    part_of_speech: Some("verb".into()),
                    examples: vec!["They booked a flight to Istanbul.".into()],
                    field_of_usage: None,
                },
            ],
            idioms: vec![
                "by the book (strictly according to the rules)".into(),
                "an open book (someone or something easily understood)".into(),
                "read someone like a book (understand someone's thoughts)".into(),
                "don't judge a book by its cover".into(),
            ],
            synonyms: vec!["volume".into(), "tome".into(), "publication".into(), "work".into()],
        },
        DictionaryEntry {
            word: "write".into(),
            phonetic: Some("/raɪt/".into()),
            etymology: Some("Old English wrītan (originally 'to scratch, carve')".into()),
            meanings: vec![
                DictionaryMeaning {
                    definition: "Mark letters, words, or other symbols on a surface, typically paper, with a pen, pencil, or keyboard.".into(),
                    part_of_speech: Some("verb (wrote, written)".into()),
                    examples: vec!["He writes twenty pages of prose every morning.".into()],
                    field_of_usage: None,
                },
                DictionaryMeaning {
                    definition: "Compose a book, article, poem, or other text.".into(),
                    part_of_speech: Some("verb".into()),
                    examples: vec!["She has written four best-selling novels.".into()],
                    field_of_usage: Some("Literature".into()),
                },
            ],
            idioms: vec![
                "written in stone (permanent and unchangeable)".into(),
                "write off (dismiss as a failure)".into(),
                "nothing to write home about (ordinary, unexceptional)".into(),
            ],
            synonyms: vec!["compose".into(), "author".into(), "pen".into(), "draft".into()],
        },
        DictionaryEntry {
            word: "novel".into(),
            phonetic: Some("/ˈnɒv.əl/".into()),
            etymology: Some("From Italian novella / Latin novellus ('new, fresh')".into()),
            meanings: vec![
                DictionaryMeaning {
                    definition: "A fictitious prose narrative of book length, typically representing character and action with some degree of realism.".into(),
                    part_of_speech: Some("noun".into()),
                    examples: vec!["Her debut novel won international critical acclaim.".into()],
                    field_of_usage: Some("Literature".into()),
                },
                DictionaryMeaning {
                    definition: "Interestingly new or unusual.".into(),
                    part_of_speech: Some("adjective".into()),
                    examples: vec!["The researcher proposed a novel approach to the problem.".into()],
                    field_of_usage: None,
                },
            ],
            idioms: vec!["novel idea".into()],
            synonyms: vec!["narrative".into(), "story".into(), "fiction".into()],
        },
        DictionaryEntry {
            word: "character".into(),
            phonetic: Some("/ˈkær.ək.tər/".into()),
            etymology: Some("From Greek kharaktēr (engraved mark, impress)".into()),
            meanings: vec![
                DictionaryMeaning {
                    definition: "A person or other being in a novel, play, or movie.".into(),
                    part_of_speech: Some("noun".into()),
                    examples: vec!["The protagonist is a deeply flawed but sympathetic character.".into()],
                    field_of_usage: Some("Literature / Drama".into()),
                },
                DictionaryMeaning {
                    definition: "The mental and moral qualities distinctive to an individual.".into(),
                    part_of_speech: Some("noun".into()),
                    examples: vec!["Adversity reveals a person's true character.".into()],
                    field_of_usage: Some("Psychology".into()),
                },
            ],
            idioms: vec![
                "in character (consistent with someone's usual personality)".into(),
                "out of character (unusual for someone)".into(),
            ],
            synonyms: vec!["persona".into(), "figure".into(), "nature".into(), "integrity".into()],
        },
        DictionaryEntry {
            word: "dilek".into(),
            phonetic: Some("/diˈlek/".into()),
            etymology: Some("Turkish loanword dilek ('wish, request, aspiration')".into()),
            meanings: vec![
                DictionaryMeaning {
                    definition: "A heartfelt wish, request, or sincere desire; also a prominent Turkish personal name.".into(),
                    part_of_speech: Some("noun / proper noun".into()),
                    examples: vec!["Dilek represents an earnest wish for literary expression.".into()],
                    field_of_usage: Some("Cross-cultural".into()),
                },
            ],
            idioms: vec!["make a wish (dilek tutmak)".into()],
            synonyms: vec!["wish".into(), "aspiration".into(), "desire".into()],
        },
    ];

    for entry in list {
        let key = entry.word.to_lowercase();
        map.entry(key).or_default().push(entry);
    }

    map
}

pub fn lookup_english(query: &str) -> Option<Vec<DictionaryEntry>> {
    let lexicon = ENGLISH_ENTRIES.get_or_init(init_english_lexicon);
    let trimmed = query.trim();
    if trimmed.is_empty() {
        return None;
    }

    let candidates = en_stem_candidates(trimmed);
    for cand in candidates {
        if let Some(entries) = lexicon.get(&cand) {
            return Some(entries.clone());
        }
    }

    None
}
