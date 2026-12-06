use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct DailyWordRecord {
    pub date: String, // "YYYY-MM-DD"
    pub words_written: i64,
    pub net_change: i64,
    pub writing_minutes: u32,
    pub target_words: Option<usize>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct HistorySummary {
    pub total_words_written: i64,
    pub current_streak_days: usize,
    pub today_words: i64,
    pub records: Vec<DailyWordRecord>,
}
