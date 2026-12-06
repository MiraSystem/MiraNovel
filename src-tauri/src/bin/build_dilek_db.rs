use rusqlite::{Connection, params};
use serde::Deserialize;
use serde_json::Value;
use std::path::Path;

#[derive(Debug, Deserialize)]
#[allow(non_snake_case)]
struct RawEntry {
    #[serde(default)]
    madde_id: Option<Value>,
    #[serde(default)]
    madde: Option<String>,
    #[serde(default)]
    lisan: Option<String>,
    #[serde(default)]
    telaffuz: Option<String>,
    #[serde(default)]
    birlesikler: Option<String>,
    #[serde(default)]
    anlamlarListe: Option<Vec<RawSense>>,
    #[serde(default)]
    atasozu: Option<Vec<RawProverb>>,
}

#[derive(Debug, Deserialize)]
#[allow(non_snake_case)]
struct RawSense {
    #[serde(default)]
    anlam: Option<String>,
    #[serde(default)]
    ozelliklerListe: Option<Vec<RawFeature>>,
    #[serde(default)]
    orneklerListe: Option<Vec<RawExample>>,
}

#[derive(Debug, Deserialize)]
struct RawFeature {
    #[serde(default)]
    tur: Option<String>,
    #[serde(default)]
    tam_adi: Option<String>,
    #[serde(default)]
    kisa_adi: Option<String>,
}

#[derive(Debug, Deserialize)]
struct RawExample {
    #[serde(default)]
    ornek: Option<String>,
    #[serde(default)]
    yazar: Option<Vec<RawAuthor>>,
}

#[derive(Debug, Deserialize)]
struct RawAuthor {
    #[serde(default)]
    tam_adi: Option<String>,
    #[serde(default)]
    kisa_adi: Option<String>,
}

#[derive(Debug, Deserialize)]
struct RawProverb {
    #[serde(default)]
    madde: Option<String>,
}

fn tr_to_lower(s: &str) -> String {
    s.chars()
        .map(|c| match c {
            'I' => 'ı',
            'İ' => 'i',
            other => other.to_lowercase().next().unwrap_or(other),
        })
        .collect()
}

fn main() -> Result<(), Box<dyn std::error::Error>> {
    let source_paths = ["tools/dilek.json", "../tools/dilek.json"];
    let source_path = source_paths
        .iter()
        .map(Path::new)
        .find(|p| p.exists())
        .ok_or("tools/dilek.json not found")?;

    println!("[build_dilek_db] Reading source from {:?}...", source_path);
    let bytes = std::fs::read(source_path)?;
    println!(
        "[build_dilek_db] Read {} MB, parsing JSON...",
        bytes.len() / (1024 * 1024)
    );
    let raw_entries: Vec<RawEntry> = serde_json::from_slice(&bytes)?;
    println!("[build_dilek_db] Loaded {} raw entries.", raw_entries.len());

    let target_paths = [
        "src-tauri/resources/dictionaries/dilek_tr.db",
        "resources/dictionaries/dilek_tr.db",
    ];
    let target_path = target_paths
        .iter()
        .map(Path::new)
        .find(|p| p.parent().map(|par| par.exists()).unwrap_or(false))
        .unwrap_or_else(|| Path::new("src-tauri/resources/dictionaries/dilek_tr.db"));

    if let Some(parent) = target_path.parent() {
        std::fs::create_dir_all(parent)?;
    }
    if target_path.exists() {
        std::fs::remove_file(target_path)?;
    }

    println!("[build_dilek_db] Creating database at {:?}...", target_path);
    let mut conn = Connection::open(target_path)?;

    conn.execute_batch(
        "PRAGMA journal_mode = OFF;
         PRAGMA synchronous = OFF;
         PRAGMA page_size = 4096;

         CREATE TABLE entries (
             id INTEGER PRIMARY KEY AUTOINCREMENT,
             madde_id TEXT,
             word TEXT NOT NULL,
             word_normalized TEXT NOT NULL,
             phonetic TEXT,
             etymology TEXT,
             meanings_json TEXT NOT NULL,
             idioms_json TEXT NOT NULL,
             compounds TEXT
         );

         CREATE INDEX idx_entries_normalized ON entries(word_normalized);
         CREATE INDEX idx_entries_word ON entries(word);",
    )?;

    let tx = conn.transaction()?;
    let mut count = 0usize;

    {
        let mut stmt = tx.prepare(
            "INSERT INTO entries (
                madde_id, word, word_normalized, phonetic, etymology, meanings_json, idioms_json, compounds
             ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)",
        )?;

        for item in raw_entries {
            let word = match item.madde {
                Some(w) if !w.trim().is_empty() => w.trim().to_string(),
                _ => continue,
            };

            let normalized = tr_to_lower(&word);
            let phonetic = item
                .telaffuz
                .map(|p| p.trim().to_string())
                .filter(|p| !p.is_empty());
            let etymology = item
                .lisan
                .map(|e| e.trim().to_string())
                .filter(|e| !e.is_empty());
            let compounds = item
                .birlesikler
                .map(|c| c.trim().to_string())
                .filter(|c| !c.is_empty());

            let madde_id = match item.madde_id {
                Some(Value::String(s)) => Some(s),
                Some(Value::Number(n)) => Some(n.to_string()),
                _ => None,
            };

            let mut meanings = Vec::new();
            if let Some(senses) = item.anlamlarListe {
                for sense in senses {
                    let def = match sense.anlam {
                        Some(d) if !d.trim().is_empty() => d.trim().to_string(),
                        _ => continue,
                    };

                    let mut part_of_speech = None;
                    let mut field_of_usage = None;

                    if let Some(features) = sense.ozelliklerListe {
                        for oz in features {
                            if oz.tur.as_deref() == Some("3") || part_of_speech.is_none() {
                                part_of_speech = oz.tam_adi.or(oz.kisa_adi);
                            } else if oz.tur.as_deref() == Some("1") {
                                field_of_usage = oz.tam_adi;
                            }
                        }
                    }

                    let mut examples = Vec::new();
                    if let Some(raw_examples) = sense.orneklerListe {
                        for ex in raw_examples {
                            if let Some(text) = ex.ornek {
                                let trimmed = text.trim();
                                if !trimmed.is_empty() {
                                    let mut full_ex = trimmed.to_string();
                                    if let Some(authors) = ex.yazar {
                                        let author_names: Vec<String> = authors
                                            .into_iter()
                                            .filter_map(|a| a.tam_adi.or(a.kisa_adi))
                                            .collect();
                                        if !author_names.is_empty() {
                                            full_ex.push_str(&format!(
                                                " — {}",
                                                author_names.join(", ")
                                            ));
                                        }
                                    }
                                    examples.push(full_ex);
                                }
                            }
                        }
                    }

                    meanings.push(serde_json::json!({
                        "part_of_speech": part_of_speech,
                        "definition": def,
                        "examples": examples,
                        "field_of_usage": field_of_usage,
                    }));
                }
            }

            let mut idioms = Vec::new();
            if let Some(atasozu) = item.atasozu {
                for prov in atasozu {
                    if let Some(m) = prov.madde {
                        let trimmed = m.trim();
                        if !trimmed.is_empty() {
                            idioms.push(trimmed.to_string());
                        }
                    }
                }
            }

            let meanings_json = serde_json::to_string(&meanings)?;
            let idioms_json = serde_json::to_string(&idioms)?;

            stmt.execute(params![
                madde_id,
                word,
                normalized,
                phonetic,
                etymology,
                meanings_json,
                idioms_json,
                compounds,
            ])?;
            count += 1;
        }
    }

    tx.commit()?;
    println!(
        "[build_dilek_db] Successfully wrote {} entries to {:?}.",
        count, target_path
    );

    // Test verification
    let mut check_stmt =
        conn.prepare("SELECT word, etymology FROM entries WHERE word_normalized = ?1")?;
    let mut rows = check_stmt.query(params!["kitap"])?;
    if let Some(row) = rows.next()? {
        let w: String = row.get(0)?;
        let e: Option<String> = row.get(1)?;
        println!(
            "[build_dilek_db] Verification OK: found '{}', etymology: {:?}",
            w, e
        );
    }

    Ok(())
}
