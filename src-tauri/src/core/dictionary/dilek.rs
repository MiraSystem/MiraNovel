use super::models::{DictionaryEntry, DictionaryMeaning};
use rusqlite::{Connection, OpenFlags, params};
use std::path::PathBuf;
use std::sync::{Mutex, OnceLock};

static DB_CONN: OnceLock<Option<Mutex<Connection>>> = OnceLock::new();

/// Wandelt Zeichen gemäß türkischer Orthografie in Kleinbuchstaben um (I -> ı, İ -> i).
pub fn tr_to_lower(s: &str) -> String {
    s.chars()
        .map(|c| match c {
            'I' => 'ı',
            'İ' => 'i',
            other => other.to_lowercase().next().unwrap_or(other),
        })
        .collect()
}

/// Ermittelt morphologische Wortstämme durch Ablösen türkischer Suffixe und Konsonantenhärtung.
pub fn tr_stem_candidates(word: &str) -> Vec<String> {
    let lower = tr_to_lower(word.trim());
    if lower.chars().count() < 2 {
        return vec![lower];
    }

    let mut candidates = vec![lower.clone()];

    // Typische türkische Kasus-, Plural- und Possessivendungen
    let suffixes = [
        "lerden", "lardan", "lerdir", "lardır", "lerin", "ların", "lere", "lara", "leri", "ları",
        "ler", "lar", "den", "dan", "ten", "tan", "de", "da", "te", "ta", "in", "ın", "un", "ün",
        "nin", "nın", "nun", "nün", "i", "ı", "u", "ü", "yi", "yı", "yu", "yü", "imiz", "ımız",
        "umuz", "ümüz", "iniz", "ınız", "unuz", "ünüz", "im", "ım", "um", "üm", "mek", "mak",
        "erek", "arak", "iyordu", "ıyordu", "uyordu", "üyordu", "iyor", "ıyor", "uyor", "üyor",
        "di", "dı", "du", "dü", "ti", "tı", "tu", "tü", "miş", "mış", "muş", "müş", "ecek", "acak",
        "e", "a",
    ];

    for suff in suffixes {
        if let Some(stem) = lower.strip_suffix(suff)
            && lower.len() > suff.len() + 1
        {
            candidates.push(stem.to_string());

            // Konsonantenrückhärtung (z. B. kitab -> kitap, ağac -> ağaç)
            if let Some(prefix) = stem.strip_suffix('b') {
                candidates.push(format!("{}p", prefix));
            } else if let Some(prefix) = stem.strip_suffix('c') {
                candidates.push(format!("{}ç", prefix));
            } else if let Some(prefix) = stem.strip_suffix('d') {
                candidates.push(format!("{}t", prefix));
            } else if let Some(prefix) = stem.strip_suffix('ğ') {
                candidates.push(format!("{}k", prefix));
            }

            // Für Verben: -mek / -mak Endung anfügen
            candidates.push(format!("{}mak", stem));
            candidates.push(format!("{}mek", stem));
        }
    }

    candidates.dedup();
    candidates
}

fn locate_db_file() -> Option<PathBuf> {
    if let Ok(custom_path) = std::env::var("MIRANOVEL_DILEK_DB") {
        let p = PathBuf::from(custom_path);
        if p.exists() {
            return Some(p);
        }
    }

    let relative_candidates = [
        PathBuf::from("resources/dict/tr/dilek_tr.db"),
        PathBuf::from("src-tauri/resources/dict/tr/dilek_tr.db"),
        PathBuf::from("../src-tauri/resources/dict/tr/dilek_tr.db"),
        PathBuf::from("resources/dictionaries/dilek_tr.db"),
        PathBuf::from("src-tauri/resources/dictionaries/dilek_tr.db"),
        PathBuf::from("../src-tauri/resources/dictionaries/dilek_tr.db"),
    ];

    for p in &relative_candidates {
        if p.exists() {
            return Some(p.clone());
        }
    }

    if let Ok(exe) = std::env::current_exe()
        && let Some(parent) = exe.parent()
    {
        let p_dict1 = parent
            .join("resources")
            .join("dict")
            .join("tr")
            .join("dilek_tr.db");
        if p_dict1.exists() {
            return Some(p_dict1);
        }
        let p_dict2 = parent.join("dict").join("tr").join("dilek_tr.db");
        if p_dict2.exists() {
            return Some(p_dict2);
        }
        let p1 = parent
            .join("resources")
            .join("dictionaries")
            .join("dilek_tr.db");
        if p1.exists() {
            return Some(p1);
        }
        let p2 = parent.join("dictionaries").join("dilek_tr.db");
        if p2.exists() {
            return Some(p2);
        }
    }

    None
}

fn get_db_connection() -> Option<&'static Mutex<Connection>> {
    DB_CONN
        .get_or_init(|| {
            let path = locate_db_file()?;
            let conn = Connection::open_with_flags(
                path,
                OpenFlags::SQLITE_OPEN_READ_ONLY
                    | OpenFlags::SQLITE_OPEN_URI
                    | OpenFlags::SQLITE_OPEN_NO_MUTEX,
            )
            .ok()?;
            Some(Mutex::new(conn))
        })
        .as_ref()
}

pub fn lookup_dilek(query: &str) -> Option<Vec<DictionaryEntry>> {
    let trimmed = query.trim();
    if trimmed.is_empty() {
        return None;
    }

    let candidates = tr_stem_candidates(trimmed);

    // Versuche zuerst die Datenbank
    if let Some(conn_mutex) = get_db_connection()
        && let Ok(conn) = conn_mutex.lock()
    {
        for cand in &candidates {
            let mut stmt = match conn.prepare(
                "SELECT word, phonetic, etymology, meanings_json, idioms_json FROM entries WHERE word_normalized = ?1",
            ) {
                Ok(s) => s,
                Err(_) => continue,
            };

            let rows = stmt.query_map(params![cand], |row| {
                let word: String = row.get(0)?;
                let phonetic: Option<String> = row.get(1)?;
                let etymology: Option<String> = row.get(2)?;
                let meanings_json: String = row.get(3)?;
                let idioms_json: String = row.get(4)?;
                Ok((word, phonetic, etymology, meanings_json, idioms_json))
            });

            if let Ok(rows) = rows {
                let mut entries = Vec::new();
                for item in rows.flatten() {
                    let (word, phonetic, etymology, meanings_json, idioms_json) = item;
                    let meanings: Vec<DictionaryMeaning> =
                        serde_json::from_str(&meanings_json).unwrap_or_default();
                    let idioms: Vec<String> =
                        serde_json::from_str(&idioms_json).unwrap_or_default();

                    entries.push(DictionaryEntry {
                        word,
                        phonetic,
                        etymology,
                        meanings,
                        idioms,
                        synonyms: Vec::new(),
                    });
                }

                if !entries.is_empty() {
                    return Some(entries);
                }
            }
        }
    }

    // Fallback: embedded minimalist dictionary (falls SQLite Datei nicht greifbar ist)
    lookup_dilek_fallback(trimmed)
}

fn lookup_dilek_fallback(query: &str) -> Option<Vec<DictionaryEntry>> {
    let candidates = tr_stem_candidates(query);
    for cand in candidates {
        if cand == "dilek" {
            return Some(vec![DictionaryEntry {
                word: "dilek".into(),
                phonetic: Some("di'lek".into()),
                etymology: Some("Türkçe (dil- kökünden)".into()),
                meanings: vec![DictionaryMeaning {
                    definition: "Bir kimsenin gerçekleşmesini istediği şey, arzu, temenni, istek."
                        .into(),
                    part_of_speech: Some("isim".into()),
                    examples: vec![
                        "Yazarın tek dileği, romanının okurların yüreğine dokunmasıydı.".into(),
                    ],
                    field_of_usage: None,
                }],
                idioms: vec!["dilek tutmak".into()],
                synonyms: vec!["arzu".into(), "istek".into()],
            }]);
        }
    }
    None
}
