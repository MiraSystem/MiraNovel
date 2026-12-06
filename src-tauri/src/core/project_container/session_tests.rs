use super::migration::{FormatDetector, ProjectFormat, ProjectMigrator};
use super::reader::ContainerReader;
use super::session::SessionManager;
use super::writer::ContainerWriter;
use std::fs;
use tempfile::tempdir;
use zip::ZipWriter;
use zip::write::SimpleFileOptions;

#[test]
fn test_format_detector() {
    let temp = tempdir().expect("tempdir");

    // 1. Legacy Directory
    let legacy_dir = temp.path().join("LegacyProject.miranovel");
    fs::create_dir_all(&legacy_dir).unwrap();
    fs::write(legacy_dir.join("project.json"), "{}").unwrap();
    fs::write(legacy_dir.join("binder.json"), "{}").unwrap();
    assert_eq!(
        FormatDetector::detect(&legacy_dir),
        ProjectFormat::LegacyDirectory
    );

    // 2. Unknown Directory
    let random_dir = temp.path().join("RandomDir");
    fs::create_dir_all(&random_dir).unwrap();
    assert_eq!(FormatDetector::detect(&random_dir), ProjectFormat::Unknown);

    // 3. Container File
    let container_file = temp.path().join("Project.miranovel");
    ContainerWriter::write_from_dir(&legacy_dir, &container_file, "Titel")
        .expect("write container");
    assert_eq!(
        FormatDetector::detect(&container_file),
        ProjectFormat::ContainerFile
    );

    // 4. Legacy ZIP
    let zip_file = temp.path().join("Backup.zip");
    {
        let f = fs::File::create(&zip_file).unwrap();
        let mut zip = ZipWriter::new(f);
        zip.start_file("dummy.txt", SimpleFileOptions::default())
            .unwrap();
        zip.finish().unwrap();
    }
    assert_eq!(
        FormatDetector::detect(&zip_file),
        ProjectFormat::LegacyZipArchive
    );
}

#[test]
fn test_session_lifecycle_and_unsaved_changes() {
    let temp = tempdir().expect("tempdir");
    let src = temp.path().join("init_project");
    fs::create_dir_all(src.join("docs")).unwrap();
    fs::write(src.join("project.json"), r#"{"title":"Mein Roman"}"#).unwrap();
    fs::write(src.join("binder.json"), r#"{"nodes":[]}"#).unwrap();
    fs::write(src.join("docs/c1.miramark"), "Original text").unwrap();

    let container_path = temp.path().join("Mein Roman.miranovel");
    ContainerWriter::write_from_dir(&src, &container_path, "Mein Roman").expect("write");

    // Session öffnen
    let mut session = SessionManager::open_session(&container_path).expect("open session");
    assert!(session.work_dir.exists());
    assert!(session.work_dir.join("project.json").exists());
    assert!(session.work_dir.join("docs/c1.miramark").exists());

    // Keine ungespeicherten Änderungen direkt nach dem Öffnen
    assert!(!SessionManager::has_unsaved_changes(&session));

    // Datei in der Arbeitskopie ändern (mind. 60 ms für Dateisystem-Zeitauflösung)
    std::thread::sleep(std::time::Duration::from_millis(60));
    fs::write(
        session.work_dir.join("docs/c1.miramark"),
        "Geänderter Text!",
    )
    .unwrap();
    std::thread::sleep(std::time::Duration::from_millis(10));
    assert!(SessionManager::has_unsaved_changes(&session));

    // Session speichern
    let manifest = SessionManager::save_session(&mut session, "Mein Roman").expect("save session");
    assert_eq!(manifest.project_title, "Mein Roman");
    assert!(!SessionManager::has_unsaved_changes(&session));

    // Sicherstellen, dass die Containerdatei aktualisiert wurde
    let inspect_temp = temp.path().join("inspect_target");
    ContainerReader::unpack_file(&container_path, &inspect_temp).expect("unpack");
    assert_eq!(
        fs::read_to_string(inspect_temp.join("docs/c1.miramark")).unwrap(),
        "Geänderter Text!"
    );

    // Session schließen
    let work_dir = session.work_dir.clone();
    SessionManager::close_session(session, false, "Mein Roman").expect("close");
    assert!(!work_dir.exists());
}

#[test]
fn test_project_migration_from_directory() {
    let temp = tempdir().expect("tempdir");
    let dir_project = temp.path().join("Altes Projekt.miranovel");
    fs::create_dir_all(&dir_project).unwrap();
    fs::write(dir_project.join("project.json"), r#"{"title":"Alt"}"#).unwrap();
    fs::write(dir_project.join("binder.json"), r#"{"nodes":[]}"#).unwrap();

    let target_file = temp.path().join("Konvertiert.miranovel");
    let result =
        ProjectMigrator::convert_directory_to_container(&dir_project, Some(&target_file), "Alt")
            .expect("migration");

    assert_eq!(result, target_file);
    assert!(target_file.exists());
    assert_eq!(
        FormatDetector::detect(&target_file),
        ProjectFormat::ContainerFile
    );
}
