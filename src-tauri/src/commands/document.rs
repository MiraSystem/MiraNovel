use super::validation::{validate_node_id, validate_project_path};
use crate::core::ProjectIo;
use crate::core::cache::IndexDb;
use crate::core::history::HistoryTracker;
use crate::core::io::atomic::{read_to_string, write_atomic_str};
use crate::core::models::{DocumentFrontmatter, DocumentMeta, ParsedMiraMark};
use chrono::Utc;
use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::fs;
use std::path::Path;

#[derive(Debug, Serialize, Deserialize, Default)]
struct HistoryState {
    #[serde(default)]
    last_words: HashMap<String, usize>,
    #[serde(default)]
    last_recorded_at: Option<String>,
}

#[derive(serde::Serialize, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ParsedMiraMarkData {
    pub frontmatter: DocumentFrontmatter,
    pub body: String,
}

#[tauri::command]
pub(crate) fn load_document(
    project_dir: String,
    node_id: String,
) -> Result<(ParsedMiraMarkData, DocumentMeta), String> {
    let path = validate_project_path(Path::new(&project_dir))?;
    validate_node_id(&node_id)?;
    let doc = ProjectIo::load_miramark(&path, &node_id).map_err(|e| e.to_string())?;
    let meta = ProjectIo::load_document_meta(&path, &node_id)
        .map_err(|e| e.to_string())?
        .unwrap_or_else(|| DocumentMeta::new(&node_id));
    Ok((
        ParsedMiraMarkData {
            frontmatter: doc.frontmatter,
            body: doc.body,
        },
        meta,
    ))
}

#[tauri::command]
pub(crate) fn save_document(
    project_dir: String,
    node_id: String,
    frontmatter: DocumentFrontmatter,
    body: String,
    meta: Option<DocumentMeta>,
) -> Result<(), String> {
    let path = validate_project_path(Path::new(&project_dir))?;
    validate_node_id(&node_id)?;
    let parsed = ParsedMiraMark { frontmatter, body };
    ProjectIo::save_miramark(&path, &node_id, &parsed)
        .map_err(|e| format!("Fehler beim Speichern des Dokuments: {}", e))?;
    let meta_to_save = meta.unwrap_or_else(|| DocumentMeta::new(&node_id));
    ProjectIo::save_document_meta(&path, &node_id, &meta_to_save)
        .map_err(|e| format!("Fehler beim Speichern der Dokument-Metadaten: {}", e))?;
    match IndexDb::open_or_create(&path) {
        Ok(db) => {
            if let Err(e) = db.index_document(
                &node_id,
                &node_id,
                &parsed.body,
                parsed.frontmatter.word_count,
                parsed.frontmatter.char_count,
            ) {
                eprintln!("[WARN] Indexierung für '{}' fehlgeschlagen: {}", node_id, e);
            }
        }
        Err(e) => {
            eprintln!("[WARN] Index-Datenbank konnte nicht geöffnet werden: {}", e);
        }
    }

    // Automatische Schreibhistorie erfassen (Delta-Tracking)
    let history_dir = path.join("history");
    let state_file = history_dir.join("state.json");
    let now = Utc::now();
    let current_words = parsed.frontmatter.word_count;

    let mut state: HistoryState = if state_file.exists() {
        read_to_string(&state_file)
            .ok()
            .and_then(|c| serde_json::from_str(&c).ok())
            .unwrap_or_default()
    } else {
        HistoryState::default()
    };

    let has_previous = state.last_words.contains_key(&node_id);
    let previous_words = state.last_words.get(&node_id).copied().unwrap_or(0);
    state.last_words.insert(node_id.clone(), current_words);

    if has_previous && current_words != previous_words {
        let delta = current_words as i64 - previous_words as i64;
        let mut minutes_delta = 1u32;
        let diff_secs = state
            .last_recorded_at
            .as_deref()
            .and_then(|ts| chrono::DateTime::parse_from_rfc3339(ts).ok())
            .map(|dt| now.signed_duration_since(dt).num_seconds())
            .unwrap_or(0);
        if diff_secs > 0 {
            let mins = (diff_secs as u32).div_ceil(60);
            minutes_delta = mins.clamp(1, 10);
        }
        let _ = HistoryTracker::record_words(&path, None, delta, minutes_delta, None);
    }

    state.last_recorded_at = Some(now.to_rfc3339());
    let _ = fs::create_dir_all(&history_dir);
    if let Ok(state_json) = serde_json::to_string(&state) {
        let _ = write_atomic_str(&state_file, &state_json);
    }

    Ok(())
}
