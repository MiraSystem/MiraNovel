use super::validation::validate_project_path;
use crate::core::history::{DailyWordRecord, HistorySummary, HistoryTracker};
use std::path::Path;

#[tauri::command]
pub(crate) fn record_writing_session(
    project_dir: String,
    words_delta: i64,
    minutes_delta: u32,
    target_words: Option<usize>,
) -> Result<DailyWordRecord, String> {
    let path = validate_project_path(Path::new(&project_dir))?;
    HistoryTracker::record_words(&path, None, words_delta, minutes_delta, target_words)
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub(crate) fn get_history_summary(project_dir: String) -> Result<HistorySummary, String> {
    let path = validate_project_path(Path::new(&project_dir))?;
    HistoryTracker::load_summary(&path).map_err(|e| e.to_string())
}
