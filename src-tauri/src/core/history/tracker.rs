use super::models::{DailyWordRecord, HistorySummary};
use crate::core::error::CoreResult;
use crate::core::io::atomic::write_atomic_str;
use chrono::Utc;
use std::fs::{self, File};
use std::io::{BufRead, BufReader};
use std::path::Path;

pub struct HistoryTracker;

impl HistoryTracker {
    pub fn record_words(
        project_dir: &Path,
        date: Option<&str>,
        words_delta: i64,
        minutes_delta: u32,
        target_words: Option<usize>,
    ) -> CoreResult<DailyWordRecord> {
        let history_dir = project_dir.join("history");
        fs::create_dir_all(&history_dir)?;

        let today = date
            .map(|s| s.to_string())
            .unwrap_or_else(|| Utc::now().format("%Y-%m-%d").to_string());

        let file_path = history_dir.join("words.jsonl");
        let mut records = Self::read_all_records(&file_path)?;

        let mut found = false;
        let mut final_record = DailyWordRecord {
            date: today.clone(),
            words_written: words_delta.max(0),
            net_change: words_delta,
            writing_minutes: minutes_delta,
            target_words,
        };

        for r in &mut records {
            if r.date == today {
                r.words_written += words_delta.max(0);
                r.net_change += words_delta;
                r.writing_minutes += minutes_delta;
                if target_words.is_some() {
                    r.target_words = target_words;
                }
                final_record = r.clone();
                found = true;
                break;
            }
        }

        if !found {
            records.push(final_record.clone());
        }

        // Write back jsonl
        let mut content = String::new();
        for r in &records {
            let line = serde_json::to_string(r)?;
            content.push_str(&line);
            content.push('\n');
        }
        write_atomic_str(&file_path, &content)?;

        Ok(final_record)
    }

    pub fn load_summary(project_dir: &Path) -> CoreResult<HistorySummary> {
        let file_path = project_dir.join("history").join("words.jsonl");
        let records = Self::read_all_records(&file_path)?;

        let today = Utc::now().format("%Y-%m-%d").to_string();
        let mut total_words: i64 = 0;
        let mut today_words: i64 = 0;

        for r in &records {
            total_words += r.words_written;
            if r.date == today {
                today_words = r.words_written;
            }
        }

        let streak = Self::calculate_streak(&records);

        Ok(HistorySummary {
            total_words_written: total_words,
            current_streak_days: streak,
            today_words,
            records,
        })
    }

    fn read_all_records(path: &Path) -> CoreResult<Vec<DailyWordRecord>> {
        if !path.exists() {
            return Ok(Vec::new());
        }

        let file = File::open(path)?;
        let reader = BufReader::new(file);
        let mut records = Vec::new();

        for line in reader.lines() {
            let line = line?;
            let trimmed = line.trim();
            if trimmed.is_empty() {
                continue;
            }
            if let Ok(record) = serde_json::from_str::<DailyWordRecord>(trimmed) {
                records.push(record);
            }
        }

        records.sort_by(|a, b| a.date.cmp(&b.date));
        Ok(records)
    }

    fn calculate_streak(records: &[DailyWordRecord]) -> usize {
        if records.is_empty() {
            return 0;
        }

        let today = Utc::now().date_naive();
        let mut streak = 0;
        let mut current_check = today;

        // Check if there's writing today or yesterday
        let wrote_today = records
            .iter()
            .any(|r| r.date == today.to_string() && r.words_written > 0);
        if !wrote_today {
            // Check yesterday
            current_check = current_check.pred_opt().unwrap_or(current_check);
        }

        loop {
            let date_str = current_check.to_string();
            let found = records
                .iter()
                .any(|r| r.date == date_str && r.words_written > 0);
            if found {
                streak += 1;
                match current_check.pred_opt() {
                    Some(prev) => current_check = prev,
                    None => break,
                }
            } else {
                break;
            }
        }

        streak
    }
}
