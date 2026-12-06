use rusqlite::{Connection, params};
use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::fs;
use std::path::Path;

pub const SCHEMA: &str = r#"
PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS metadata (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS synsets (
  id INTEGER PRIMARY KEY,
  source_synset_id TEXT,
  description TEXT
);
CREATE TABLE IF NOT EXISTS terms (
  id INTEGER PRIMARY KEY,
  synset_id INTEGER NOT NULL REFERENCES synsets(id) ON DELETE CASCADE,
  word TEXT NOT NULL,
  word_key TEXT NOT NULL,
  register TEXT,
  UNIQUE(synset_id, word)
);
CREATE INDEX IF NOT EXISTS idx_terms_word_key ON terms(word_key);
CREATE INDEX IF NOT EXISTS idx_terms_synset ON terms(synset_id);
"#;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SynonymRecord {
    pub word: String,
    pub synonym: String,
    pub group_id: String,
    pub register: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ImportResult {
    pub success: bool,
    pub target_path: String,
    pub groups_count: usize,
    pub terms_count: usize,
    pub message: String,
}

pub fn normalize_key(word: &str, lang: &str) -> String {
    let mut s = word.trim().to_string();
    if lang.to_lowercase().starts_with("tr") {
        s = s.replace('I', "ı").replace('İ', "i");
    }
    s.to_lowercase()
}

pub fn parse_dictionary_content(
    content: &str,
    fmt: &str,
    _lang: &str,
) -> Result<Vec<SynonymRecord>, String> {
    let fmt_lower = fmt.trim().to_lowercase();
    let mut records = Vec::new();

    match fmt_lower.as_str() {
        "csv" | "tsv" => {
            let delimiter = if fmt_lower == "tsv" { '\t' } else { ',' };
            let mut lines = content.lines();
            let header_line = lines.next().ok_or_else(|| "Datei ist leer".to_string())?;
            let headers: Vec<&str> = header_line.split(delimiter).map(|h| h.trim()).collect();

            let word_idx = headers
                .iter()
                .position(|h| h.eq_ignore_ascii_case("word"))
                .ok_or_else(|| "Spalte 'word' fehlt in CSV/TSV".to_string())?;
            let syn_idx = headers
                .iter()
                .position(|h| h.eq_ignore_ascii_case("synonym"))
                .ok_or_else(|| "Spalte 'synonym' fehlt in CSV/TSV".to_string())?;
            let grp_idx = headers
                .iter()
                .position(|h| h.eq_ignore_ascii_case("group_id"));
            let reg_idx = headers
                .iter()
                .position(|h| h.eq_ignore_ascii_case("register"));

            for (i, line) in lines.enumerate() {
                let trimmed = line.trim();
                if trimmed.is_empty() {
                    continue;
                }
                let cols: Vec<&str> = line.split(delimiter).collect();
                let word = cols.get(word_idx).unwrap_or(&"").trim().to_string();
                let synonym = cols.get(syn_idx).unwrap_or(&"").trim().to_string();
                if word.is_empty() || synonym.is_empty() {
                    continue;
                }
                let group_id = grp_idx
                    .and_then(|idx| cols.get(idx))
                    .map(|s| s.trim().to_string())
                    .filter(|s| !s.is_empty())
                    .unwrap_or_else(|| format!("pair:{}", i));
                let register = reg_idx
                    .and_then(|idx| cols.get(idx))
                    .map(|s| s.trim().to_string())
                    .filter(|s| !s.is_empty());

                records.push(SynonymRecord {
                    word,
                    synonym,
                    group_id,
                    register,
                });
            }
        }
        "json" => {
            if let Ok(list) = serde_json::from_str::<Vec<serde_json::Value>>(content) {
                parse_json_array(&list, &mut records);
            } else if let Ok(obj) =
                serde_json::from_str::<serde_json::Map<String, serde_json::Value>>(content)
            {
                if let Some(entries) = obj.get("entries").and_then(|v| v.as_array()) {
                    parse_json_array(entries, &mut records);
                } else if let Some(words) = obj.get("words").and_then(|v| v.as_array()) {
                    parse_json_array(words, &mut records);
                } else {
                    return Err(
                        "JSON muss eine Liste oder ein Objekt mit 'entries' oder 'words' sein"
                            .to_string(),
                    );
                }
            } else {
                return Err("Ungültiges JSON-Format".to_string());
            }
        }
        "txt" => {
            for (i, line) in content.lines().enumerate() {
                let trimmed = line.trim();
                if trimmed.is_empty() || trimmed.starts_with('#') {
                    continue;
                }
                let parts: Vec<&str> = trimmed.splitn(2, ';').collect();
                if parts.len() < 2 {
                    continue;
                }
                let word = parts[0].trim().to_string();
                let group_id = format!("line:{}", i);
                for syn in parts[1].split(',') {
                    let syn_trimmed = syn.trim();
                    if !word.is_empty() && !syn_trimmed.is_empty() {
                        records.push(SynonymRecord {
                            word: word.clone(),
                            synonym: syn_trimmed.to_string(),
                            group_id: group_id.clone(),
                            register: None,
                        });
                    }
                }
            }
        }
        _ => return Err(format!("Nicht unterstütztes Format '{}'", fmt)),
    }

    if records.is_empty() {
        return Err("Keine gültigen Synonympaare gefunden.".to_string());
    }

    Ok(records)
}

fn parse_json_array(list: &[serde_json::Value], records: &mut Vec<SynonymRecord>) {
    for (i, item) in list.iter().enumerate() {
        if let Some(obj) = item.as_object() {
            let word = obj
                .get("word")
                .and_then(|v| v.as_str())
                .unwrap_or("")
                .trim()
                .to_string();
            let group_id = obj
                .get("group_id")
                .and_then(|v| v.as_str())
                .map(|s| s.trim().to_string())
                .filter(|s| !s.is_empty())
                .unwrap_or_else(|| format!("pair:{}", i));
            let register = obj
                .get("register")
                .and_then(|v| v.as_str())
                .map(|s| s.trim().to_string())
                .filter(|s| !s.is_empty());

            let mut syn_list: Vec<String> = Vec::new();
            if let Some(syns) = obj.get("synonyms").or_else(|| obj.get("synonym")) {
                if let Some(arr) = syns.as_array() {
                    for v in arr {
                        if let Some(s) = v.as_str() {
                            let trimmed = s.trim();
                            if !trimmed.is_empty() {
                                syn_list.push(trimmed.to_string());
                            }
                        }
                    }
                } else if let Some(s) = syns.as_str() {
                    for part in s.split(',') {
                        let trimmed = part.trim();
                        if !trimmed.is_empty() {
                            syn_list.push(trimmed.to_string());
                        }
                    }
                }
            }

            for syn in syn_list {
                if !word.is_empty() && !syn.is_empty() {
                    records.push(SynonymRecord {
                        word: word.clone(),
                        synonym: syn,
                        group_id: group_id.clone(),
                        register: register.clone(),
                    });
                }
            }
        }
    }
}

pub fn create_sqlite_database(
    dest_path: &Path,
    lang: &str,
    records: &[SynonymRecord],
    source: &str,
    license: &str,
    source_url: &str,
    overwrite: bool,
) -> Result<(usize, usize), String> {
    if dest_path.exists() && !overwrite {
        return Err(format!(
            "Zieldatei '{}' existiert bereits.",
            dest_path.display()
        ));
    }

    if let Some(parent) = dest_path.parent() {
        fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }

    let temp_path = dest_path.with_extension("tmp.db");
    if temp_path.exists() {
        let _ = fs::remove_file(&temp_path);
    }

    let mut conn = Connection::open(&temp_path).map_err(|e| e.to_string())?;

    conn.execute_batch(SCHEMA).map_err(|e| e.to_string())?;

    let tx = conn.transaction().map_err(|e| e.to_string())?;

    {
        let mut meta_stmt = tx
            .prepare("INSERT INTO metadata(key, value) VALUES (?1, ?2)")
            .map_err(|e| e.to_string())?;
        meta_stmt
            .execute(params!["schema_version", "1"])
            .map_err(|e| e.to_string())?;
        meta_stmt
            .execute(params!["language", lang])
            .map_err(|e| e.to_string())?;
        meta_stmt
            .execute(params!["source", source])
            .map_err(|e| e.to_string())?;
        meta_stmt
            .execute(params!["license", license])
            .map_err(|e| e.to_string())?;
        meta_stmt
            .execute(params!["source_url", source_url])
            .map_err(|e| e.to_string())?;
    }

    let mut group_map: HashMap<String, i64> = HashMap::new();
    let mut synset_stmt = tx
        .prepare("INSERT INTO synsets(source_synset_id) VALUES (?1)")
        .map_err(|e| e.to_string())?;
    let mut term_stmt = tx.prepare("INSERT OR IGNORE INTO terms(synset_id, word, word_key, register) VALUES (?1, ?2, ?3, ?4)").map_err(|e| e.to_string())?;

    for rec in records {
        let sid = if let Some(&id) = group_map.get(&rec.group_id) {
            id
        } else {
            synset_stmt
                .execute(params![rec.group_id])
                .map_err(|e| e.to_string())?;
            let id = tx.last_insert_rowid();
            group_map.insert(rec.group_id.clone(), id);
            id
        };

        for term in [&rec.word, &rec.synonym] {
            let key = normalize_key(term, lang);
            term_stmt
                .execute(params![sid, term, key, rec.register.as_deref()])
                .map_err(|e| e.to_string())?;
        }
    }

    drop(synset_stmt);
    drop(term_stmt);

    let groups_count: usize = tx
        .query_row("SELECT COUNT(*) FROM synsets", [], |r| r.get(0))
        .unwrap_or(0);
    let terms_count: usize = tx
        .query_row("SELECT COUNT(*) FROM terms", [], |r| r.get(0))
        .unwrap_or(0);

    tx.commit().map_err(|e| e.to_string())?;
    drop(conn);

    if dest_path.exists() {
        fs::remove_file(dest_path).map_err(|e| e.to_string())?;
    }
    fs::rename(&temp_path, dest_path).map_err(|e| e.to_string())?;

    Ok((groups_count, terms_count))
}
