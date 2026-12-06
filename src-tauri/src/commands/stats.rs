use super::validation::validate_project_path;
use crate::core::ProjectIo;
use crate::core::compile::models::SectionType;
use crate::core::history::HistoryTracker;
use crate::core::io::atomic::{read_to_string, write_atomic_str};
use crate::core::models::{BinderNode, NodeType};
use serde::{Deserialize, Serialize};
use std::collections::HashSet;
use std::fs;
use std::path::Path;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ManuscriptStats {
    pub total_words: usize,
    pub total_chars: usize,
    pub scenes: usize,
    pub chapters: usize,
    pub today_words: usize,
}

#[derive(Debug, Serialize, Deserialize)]
struct StatsCache {
    max_mtime_secs: u64,
    stats: ManuscriptStats,
}

#[tauri::command]
pub(crate) fn get_manuscript_stats(project_dir: String) -> Result<ManuscriptStats, String> {
    let path = validate_project_path(Path::new(&project_dir))?;

    let docs_dir = path.join("docs");
    let cache_dir = path.join(".cache");
    let cache_file = cache_dir.join("manuscript_stats.json");

    // Berechne maximale mtime der Dokumente
    let mut current_max_mtime = 0u64;
    if let Ok(entries) = fs::read_dir(&docs_dir) {
        for entry in entries.flatten() {
            let mtime = entry
                .metadata()
                .ok()
                .and_then(|m| m.modified().ok())
                .and_then(|t| t.duration_since(std::time::UNIX_EPOCH).ok())
                .map(|d| d.as_secs())
                .unwrap_or(0);
            if mtime > current_max_mtime {
                current_max_mtime = mtime;
            }
        }
    }

    // Prüfe Cache
    if cache_file.exists() {
        let cached_opt = read_to_string(&cache_file)
            .ok()
            .and_then(|c| serde_json::from_str::<StatsCache>(&c).ok());
        if let Some(cached) = cached_opt.filter(|c| c.max_mtime_secs >= current_max_mtime) {
            // Aktualisiere today_words live aus dem HistoryTracker
            let mut fresh_stats = cached.stats;
            if let Ok(summary) = HistoryTracker::load_summary(&path) {
                fresh_stats.today_words = summary.today_words.max(0) as usize;
            }
            return Ok(fresh_stats);
        }
    }

    // Neu berechnen aus Binder und Frontmatter
    let (_, binder) = ProjectIo::open_project(&path).map_err(|e| e.to_string())?;

    // Sammle alle Manuskript-Knoten
    let manuscript_ids = get_manuscript_node_ids(&binder.nodes);

    let mut total_words = 0usize;
    let mut total_chars = 0usize;
    let mut scenes = 0usize;
    let mut chapters = 0usize;

    for node in &binder.nodes {
        if !manuscript_ids.contains(&node.id) || node.node_type == NodeType::Trash {
            continue;
        }

        if node.node_type == NodeType::Folder {
            chapters += 1;
        } else if node.node_type == NodeType::Text {
            scenes += 1;
            if let Ok(fm) = ProjectIo::read_frontmatter(&path, &node.id) {
                total_words += fm.word_count;
                total_chars += fm.char_count;
            }
        }
    }

    let today_words = HistoryTracker::load_summary(&path)
        .map(|s| s.today_words.max(0) as usize)
        .unwrap_or(0);

    let stats = ManuscriptStats {
        total_words,
        total_chars,
        scenes,
        chapters,
        today_words,
    };

    // Im Cache ablegen
    let _ = fs::create_dir_all(&cache_dir);
    let cache_obj = StatsCache {
        max_mtime_secs: current_max_mtime,
        stats: stats.clone(),
    };
    if let Ok(json_str) = serde_json::to_string(&cache_obj) {
        let _ = write_atomic_str(&cache_file, &json_str);
    }

    Ok(stats)
}

fn get_manuscript_node_ids(nodes: &[BinderNode]) -> HashSet<String> {
    let mut result = HashSet::new();
    // Finde Manuskript-Wurzel oder Hauptordner
    let ms_roots: Vec<&BinderNode> = nodes
        .iter()
        .filter(|n| {
            n.node_type == NodeType::Folder
                && (n.section_type == Some(SectionType::Chapter)
                    || n.section_type == Some(SectionType::Scene)
                    || (n.parent_id.is_none() && n.title.to_lowercase().contains("manuskript")))
        })
        .collect();

    let mut current_level: Vec<String> = ms_roots.iter().map(|n| n.id.clone()).collect();
    for id in &current_level {
        result.insert(id.clone());
    }

    // Falls keine spezifischen Wurzeln markiert sind, alle Texte mit include_in_compile nehmen
    if result.is_empty() {
        for n in nodes {
            if n.include_in_compile && n.node_type == NodeType::Text {
                result.insert(n.id.clone());
            }
        }
        return result;
    }

    while !current_level.is_empty() {
        let children: Vec<String> = nodes
            .iter()
            .filter(|n| {
                if let Some(parent) = &n.parent_id {
                    current_level.contains(parent)
                } else {
                    false
                }
            })
            .map(|n| n.id.clone())
            .collect();

        for child in &children {
            result.insert(child.clone());
        }
        current_level = children;
    }

    result
}
