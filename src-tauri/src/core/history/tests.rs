use super::*;
use tempfile::tempdir;

#[test]
fn test_history_tracker_record_and_summary() {
    let dir = tempdir().unwrap();
    let project_dir = dir.path();

    // 1. Tag 1 aufzeichnen
    let rec1 =
        HistoryTracker::record_words(project_dir, Some("2026-10-18"), 850, 30, Some(1000)).unwrap();
    assert_eq!(rec1.words_written, 850);
    assert_eq!(rec1.writing_minutes, 30);

    // 2. Tag 2 aufzeichnen
    let _ = HistoryTracker::record_words(project_dir, Some("2026-10-19"), 1200, 45, Some(1000))
        .unwrap();

    // 3. Tag 2 nochmals aufzeichnen (Inkrementieren am selben Tag)
    let rec2_updated =
        HistoryTracker::record_words(project_dir, Some("2026-10-19"), 300, 15, None).unwrap();
    assert_eq!(rec2_updated.words_written, 1500);
    assert_eq!(rec2_updated.writing_minutes, 60);

    // 4. Zusammenfassung laden
    let summary = HistoryTracker::load_summary(project_dir).unwrap();
    assert_eq!(summary.total_words_written, 2350); // 850 + 1500
    assert_eq!(summary.records.len(), 2);
    assert_eq!(summary.records[0].date, "2026-10-18");
    assert_eq!(summary.records[1].date, "2026-10-19");
}
