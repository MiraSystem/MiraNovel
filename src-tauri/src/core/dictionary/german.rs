use super::models::{DictionaryEntry, DictionaryMeaning};
use rusqlite::{Connection, OpenFlags, params};
use std::collections::HashMap;
use std::path::PathBuf;
use std::sync::{Mutex, OnceLock};

static GERMAN_ENTRIES: OnceLock<HashMap<String, Vec<DictionaryEntry>>> = OnceLock::new();
static DE_DB_CONN: OnceLock<Option<Mutex<Connection>>> = OnceLock::new();

fn locate_german_db() -> Option<PathBuf> {
    if let Ok(custom_path) = std::env::var("MIRANOVEL_DILEK_DE_DB") {
        let p = PathBuf::from(custom_path);
        if p.exists() {
            return Some(p);
        }
    }

    let candidates = [
        PathBuf::from("resources/dict/de/dilek_de.db"),
        PathBuf::from("src-tauri/resources/dict/de/dilek_de.db"),
        PathBuf::from("../src-tauri/resources/dict/de/dilek_de.db"),
        PathBuf::from("resources/dictionaries/de-DE/dilek_de.db"),
    ];

    for c in &candidates {
        if c.exists() {
            return Some(c.clone());
        }
    }

    if let Ok(exe) = std::env::current_exe()
        && let Some(parent) = exe.parent()
    {
        let p1 = parent
            .join("resources")
            .join("dict")
            .join("de")
            .join("dilek_de.db");
        if p1.exists() {
            return Some(p1);
        }
        let p2 = parent.join("dict").join("de").join("dilek_de.db");
        if p2.exists() {
            return Some(p2);
        }
    }

    None
}

fn get_de_db_connection() -> Option<&'static Mutex<Connection>> {
    DE_DB_CONN
        .get_or_init(|| {
            let path = locate_german_db()?;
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

pub fn lookup_german_db_synonyms(word: &str) -> Vec<String> {
    let word_key = word.trim().to_lowercase();
    if word_key.is_empty() {
        return Vec::new();
    }

    let conn_mutex = match get_de_db_connection() {
        Some(c) => c,
        None => return Vec::new(),
    };

    let conn = match conn_mutex.lock() {
        Ok(c) => c,
        Err(_) => return Vec::new(),
    };

    let mut stmt = match conn
        .prepare("SELECT DISTINCT synset_id FROM terms WHERE word_key = ?1 ORDER BY synset_id")
    {
        Ok(s) => s,
        Err(_) => return Vec::new(),
    };

    let synset_ids: Vec<i64> = stmt
        .query_map(params![word_key], |row| row.get(0))
        .map(|rows| rows.flatten().collect())
        .unwrap_or_default();

    let mut term_stmt = match conn.prepare(
        "SELECT DISTINCT word FROM terms WHERE synset_id = ?1 AND word_key <> ?2 ORDER BY word",
    ) {
        Ok(s) => s,
        Err(_) => return Vec::new(),
    };

    let mut synonyms = Vec::new();
    for id in synset_ids {
        if let Ok(rows) = term_stmt.query_map(params![id, word_key], |row| row.get(0)) {
            for word in rows.flatten() {
                synonyms.push(word);
            }
        }
    }

    synonyms.dedup();
    synonyms
}

pub fn de_stem_candidates(word: &str) -> Vec<String> {
    let lower = word.trim().to_lowercase();
    if lower.len() < 3 {
        return vec![lower];
    }

    let mut candidates = vec![lower.clone()];
    let suffixes = [
        "ungen", "heiten", "keiten", "schaften", "ischen", "ischer", "isches", "ischem", "test",
        "est", "end", "ung", "heit", "keit", "schaft", "isch", "ten", "tet", "te", "en", "er",
        "es", "em", "st", "e", "n", "s",
    ];

    for suff in suffixes {
        if lower.ends_with(suff) && lower.len() > suff.len() + 2 {
            let stem = &lower[..lower.len() - suff.len()];
            candidates.push(stem.to_string());
            // Verb-Infinitiv auf -en
            candidates.push(format!("{}en", stem));
        }
    }

    candidates.dedup();
    candidates
}

fn init_german_lexicon() -> HashMap<String, Vec<DictionaryEntry>> {
    let mut map: HashMap<String, Vec<DictionaryEntry>> = HashMap::new();

    let list = vec![
        DictionaryEntry {
            word: "Buch".into(),
            phonetic: Some("[buːx]".into()),
            etymology: Some("Althochdeutsch buoh (ursprünglich Schreibtäfelchen aus Buchenholz)".into()),
            meanings: vec![
                DictionaryMeaning {
                    definition: "Größeres Druckwerk oder Manuskript aus beschriebenen, bedruckten oder leeren Blättern, die gebunden sind.".into(),
                    part_of_speech: Some("Substantiv, Neutrum".into()),
                    examples: vec![
                        "Sie schlug das Buch auf und tauchte in die Handlung ein.".into(),
                        "Sein neues Buch erscheint im Herbst.".into(),
                    ],
                    field_of_usage: Some("Literatur / Verlagswesen".into()),
                },
                DictionaryMeaning {
                    definition: "Hauptabteilung eines umfangreichen literarischen Werkes.".into(),
                    part_of_speech: Some("Substantiv, Neutrum".into()),
                    examples: vec!["Im ersten Buch der Trilogie lernen wir den Protagonisten kennen.".into()],
                    field_of_usage: Some("Literaturwissenschaft".into()),
                },
            ],
            idioms: vec![
                "ein Buch mit sieben Siegeln sein (völlig unverständlich sein)".into(),
                "wie ein Buch sprechen (gewandt und druckreif reden)".into(),
                "zu Buche schlagen (sich spürbar auswirken)".into(),
                "etwas nach Vorschrift und wie im Buche tun".into(),
            ],
            synonyms: vec!["Band".into(), "Werk".into(), "Schrift".into(), "Wälzer".into()],
        },
        DictionaryEntry {
            word: "schreiben".into(),
            phonetic: Some("[ˈʃʁaɪ̯bn̩]".into()),
            etymology: Some("Althochdeutsch scrīban, entlehnt aus lateinisch scribere".into()),
            meanings: vec![
                DictionaryMeaning {
                    definition: "Gedanken, Worte oder Sprache in Schriftzeichen auf einem Trägermedium festhalten.".into(),
                    part_of_speech: Some("Verb (unregelmäßig, schrieb, geschrieben)".into()),
                    examples: vec![
                        "Er schreibt jeden Tag konzentriert an seinem Manuskript.".into(),
                        "Die Szene schrieb sich wie von selbst.".into(),
                    ],
                    field_of_usage: None,
                },
                DictionaryMeaning {
                    definition: "Ein literarisches, journalistisches oder wissenschaftliches Werk verfassen.".into(),
                    part_of_speech: Some("Verb".into()),
                    examples: vec!["Sie schreibt an einem historischen Kriminalroman.".into()],
                    field_of_usage: Some("Schriftstellerei".into()),
                },
            ],
            idioms: vec![
                "sich etwas hinter die Ohren schreiben (sich etwas gut merken)".into(),
                "großschreiben (etwas besondere Bedeutung beimessen)".into(),
                "Geschichte schreiben (eine bedeutsame Tat vollbringen)".into(),
            ],
            synonyms: vec!["verfassen".into(), "tippen".into(), "niederschreiben".into(), "formulieren".into()],
        },
        DictionaryEntry {
            word: "Autor".into(),
            phonetic: Some("[ˈaʊ̯toːɐ̯]".into()),
            etymology: Some("Lateinisch auctor (Urheber, Schöpfer, Verfasser)".into()),
            meanings: vec![
                DictionaryMeaning {
                    definition: "Urheber oder Verfasser eines sprachlichen, künstlerischen oder wissenschaftlichen Werkes.".into(),
                    part_of_speech: Some("Substantiv, Maskulinum".into()),
                    examples: vec!["Der Autor las bewegende Passagen aus seinem unveröffentlichten Kapitel vor.".into()],
                    field_of_usage: Some("Literatur".into()),
                },
            ],
            idioms: vec!["seines eigenen Glückes Autor sein".into()],
            synonyms: vec!["Schriftsteller".into(), "Verfasser".into(), "Schöpfer".into(), "Urheber".into()],
        },
        DictionaryEntry {
            word: "Roman".into(),
            phonetic: Some("[ʁoˈmaːn]".into()),
            etymology: Some("Aus altfranzösisch romanz (volkssprachlich geschriebene Dichtung)".into()),
            meanings: vec![
                DictionaryMeaning {
                    definition: "Literarische Großform der Epik in Prosa, die ein vielschichtiges Schicksal oder Geschehen darstellt.".into(),
                    part_of_speech: Some("Substantiv, Maskulinum".into()),
                    examples: vec!["Der Roman zieht den Leser durch seine atmosphärische Dichte in den Bann.".into()],
                    field_of_usage: Some("Literaturwissenschaft".into()),
                },
            ],
            idioms: vec![
                "daraus könnte man einen ganzen Roman machen (das ist sehr ereignisreich)".into(),
            ],
            synonyms: vec!["Erzählung".into(), "Prosawerk".into(), "Belletristik".into()],
        },
        DictionaryEntry {
            word: "Kapitel".into(),
            phonetic: Some("[kaˈpiːtl̩]".into()),
            etymology: Some("Lateinisch capitulum (Köpfchen, kleiner Abschnitt)".into()),
            meanings: vec![
                DictionaryMeaning {
                    definition: "Hauptabschnitt eines Buches oder längeren Textes.".into(),
                    part_of_speech: Some("Substantiv, Neutrum".into()),
                    examples: vec!["Das dritte Kapitel endet mit einem dramatischen Cliffhanger.".into()],
                    field_of_usage: Some("Buchwesen".into()),
                },
                DictionaryMeaning {
                    definition: "Ein bestimmter Lebensabschnitt oder thematischer Sachverhalt.".into(),
                    part_of_speech: Some("Substantiv, Neutrum".into()),
                    examples: vec!["Damit begann ein völlig neues Kapitel in ihrem Leben.".into()],
                    field_of_usage: None,
                },
            ],
            idioms: vec![
                "ein neues Kapitel aufschlagen (einen Neuanfang wagen)".into(),
                "ein trauriges Kapitel (eine betrübliche Angelegenheit)".into(),
            ],
            synonyms: vec!["Abschnitt".into(), "Teil".into(), "Passage".into()],
        },
        DictionaryEntry {
            word: "Wort".into(),
            phonetic: Some("[vɔʁt]".into()),
            etymology: Some("Althochdeutsch wort (Ausspruch, Rede)".into()),
            meanings: vec![
                DictionaryMeaning {
                    definition: "Kleinste selbstständige Bedeutungseinheit einer Sprache.".into(),
                    part_of_speech: Some("Substantiv, Neutrum (Plural: Wörter)".into()),
                    examples: vec!["Jedes einzelne Wort im Satz muss seinen Platz verdienen.".into()],
                    field_of_usage: Some("Linguistik".into()),
                },
                DictionaryMeaning {
                    definition: "Verbindliche Zusage, Versprechen oder Ausspruch.".into(),
                    part_of_speech: Some("Substantiv, Neutrum (Plural: Worte)".into()),
                    examples: vec!["Er gab ihr sein Wort, das Geheimnis zu bewahren.".into()],
                    field_of_usage: None,
                },
            ],
            idioms: vec![
                "ein Mann, ein Wort (zuverlässig sein)".into(),
                "aufs Wort hören (gehorchen)".into(),
                "kein Blatt vor den Mund nehmen".into(),
                "jemandem das Wort im Munde herumdrehen".into(),
            ],
            synonyms: vec!["Ausdruck".into(), "Vokabel".into(), "Begriff".into(), "Zusage".into()],
        },
        DictionaryEntry {
            word: "Dilek".into(),
            phonetic: Some("[diˈlek]".into()),
            etymology: Some("Aus dem Türkischen dilek (Wunsch, Bitte, Bestreben)".into()),
            meanings: vec![
                DictionaryMeaning {
                    definition: "Wunsch, Herzensanliegen, Bestreben oder Bitte; auch geläufiger Personenname.".into(),
                    part_of_speech: Some("Substantiv / Eigenname".into()),
                    examples: vec!["Dilek steht für ein ehrliches, tief empfundenes Anliegen.".into()],
                    field_of_usage: Some("Kultur / Sprachvergleich".into()),
                },
            ],
            idioms: vec!["einen Dilek hegen (einen innigen Wunsch tragen)".into()],
            synonyms: vec!["Wunsch".into(), "Begehren".into(), "Herzenswunsch".into()],
        },
    ];

    for entry in list {
        let key = entry.word.to_lowercase();
        map.entry(key).or_default().push(entry);
    }

    map
}

pub fn lookup_german(query: &str) -> Option<Vec<DictionaryEntry>> {
    let trimmed = query.trim();
    if trimmed.is_empty() {
        return None;
    }

    let candidates = de_stem_candidates(trimmed);
    let mut db_synonyms = Vec::new();
    for cand in &candidates {
        let syns = lookup_german_db_synonyms(cand);
        if !syns.is_empty() {
            db_synonyms.extend(syns);
        }
    }
    db_synonyms.dedup();

    let lexicon = GERMAN_ENTRIES.get_or_init(init_german_lexicon);
    for cand in candidates {
        if let Some(mut entries) = lexicon.get(&cand).cloned() {
            if !db_synonyms.is_empty() {
                for e in &mut entries {
                    e.synonyms.extend(db_synonyms.clone());
                    e.synonyms.dedup();
                }
            }
            return Some(entries);
        }
    }

    if !db_synonyms.is_empty() {
        return Some(vec![DictionaryEntry {
            word: trimmed.to_string(),
            phonetic: None,
            etymology: Some("OpenThesaurus Synonymdatenbank".to_string()),
            meanings: vec![DictionaryMeaning {
                definition: format!("Synonyme für '{}'", trimmed),
                part_of_speech: None,
                examples: Vec::new(),
                field_of_usage: None,
            }],
            idioms: Vec::new(),
            synonyms: db_synonyms,
        }]);
    }

    None
}
