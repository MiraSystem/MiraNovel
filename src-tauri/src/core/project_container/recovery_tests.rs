use super::recovery::RecoveryManager;
use super::session::SessionManager;
use super::writer::ContainerWriter;
use crate::core::ProjectIo;
use std::fs;

#[test]
fn test_recovery_lifecycle() {
    let temp = tempfile::tempdir().unwrap();
    let project_dir = ProjectIo::create_project(temp.path(), "RecoveryTest", None).unwrap();
    let container = temp.path().join("RecoveryTest_file.miranovel");
    ContainerWriter::write_from_dir(&project_dir, &container, "RecoveryTest").unwrap();

    // 1. Session öffnen
    let session = SessionManager::open_session(&container).unwrap();
    assert!(session.work_dir.exists());

    // 2. Modifikation in der Arbeitskopie simulieren (ungespeicherte Änderung)
    std::thread::sleep(std::time::Duration::from_millis(60));
    let doc_path = session.work_dir.join("docs").join("test_change.md");
    fs::write(&doc_path, "Nicht gespeicherter Text").unwrap();
    std::thread::sleep(std::time::Duration::from_millis(10));

    // 3. Scanner soll die verwaiste Sitzung finden
    let crashed = RecoveryManager::scan_crashed_sessions();
    let found = crashed.iter().find(|s| s.container_path == container);
    assert!(found.is_some(), "Verwaiste Sitzung muss gefunden werden");

    let rec = found.unwrap();
    assert_eq!(rec.container_path, container);
    assert!(rec.has_unsaved_changes);

    // 4. Recovery durchführen
    let recovered = RecoveryManager::recover_session(&session.work_dir, "RecoveryTest").unwrap();
    assert_eq!(recovered.container_path, container);

    // 5. Verwerfen/Aufräumen
    RecoveryManager::discard_crashed_session(&session.work_dir).unwrap();
    assert!(!session.work_dir.exists());
}
