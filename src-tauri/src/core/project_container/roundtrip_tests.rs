use crate::core::ProjectIo;
use crate::core::models::{
    BinderNode, DocumentFrontmatter, DocumentMeta, NodeType, ParsedMiraMark,
};
use crate::core::project_container::{
    ContainerReader, ContainerWriter, FormatDetector, ProjectFormat, SessionManager,
};
use chrono::Utc;
use tempfile::tempdir;

#[test]
fn test_full_project_container_roundtrip_all_subsystems() {
    let temp = tempdir().expect("tempdir");

    // 1. Initiales Projekt mit erweiterten Strukturen erzeugen
    let source_dir = ProjectIo::create_project(temp.path(), "Epos", Some("Autor".into()))
        .expect("create_project");

    // Dokumente mit Inhalt und Metadaten anreichern
    let (mut project, mut binder) =
        ProjectIo::open_project(&source_dir).expect("open_project initial");

    // Neues Kapitel und Szene hinzufügen
    let ch_id = "chapter_extra".to_string();
    binder.nodes.push(BinderNode {
        id: ch_id.clone(),
        parent_id: Some("manuscript".into()),
        order: 2,
        node_type: NodeType::Folder,
        title: "Kapitel 2: Die Reise".into(),
        icon: None,
        label_id: None,
        status_id: None,
        include_in_compile: true,
        section_type: None,
    });

    let sc_id = "scene_extra".to_string();
    binder.nodes.push(BinderNode {
        id: sc_id.clone(),
        parent_id: Some(ch_id.clone()),
        order: 1,
        node_type: NodeType::Text,
        title: "Szene: Am Fluss".into(),
        icon: None,
        label_id: None,
        status_id: None,
        include_in_compile: true,
        section_type: None,
    });

    let mark = ParsedMiraMark {
        frontmatter: DocumentFrontmatter {
            id: sc_id.clone(),
            language: "de-DE".into(),
            updated_at: Utc::now(),
            word_count: 5,
            char_count: 30,
        },
        body: "Der Fluss strömte unaufhaltsam.".into(),
    };
    ProjectIo::save_miramark(&source_dir, &sc_id, &mark).unwrap();

    let mut meta = DocumentMeta::new(sc_id.clone());
    meta.synopsis = "Eine kurze Rast am Ufer.".into();
    meta.notes = "Hier den Konflikt andeuten.".into();
    meta.keywords = vec!["Fluss".into(), "Reise".into()];
    ProjectIo::save_document_meta(&source_dir, &sc_id, &meta).unwrap();

    project.settings.default_language = "en-US".into();
    ProjectIo::save_project_config(&source_dir, &project).unwrap();
    ProjectIo::save_binder(&source_dir, &binder).unwrap();

    // 2. Als Container packen
    let container_path = temp.path().join("Epos_file.miranovel");
    let manifest = ContainerWriter::write_from_dir(&source_dir, &container_path, &project.title)
        .expect("write container");

    assert_eq!(manifest.project_title, "Epos");
    assert_eq!(
        FormatDetector::detect(&container_path),
        ProjectFormat::ContainerFile
    );

    // 3. Inspektion ohne Entpacken prüfen
    let (header, read_manifest) = ContainerReader::inspect_file(&container_path).unwrap();
    assert_eq!(header.container_type, 1);
    assert_eq!(read_manifest.project_title, "Epos");

    // 4. Session öffnen (private Arbeitskopie)
    let mut session = SessionManager::open_session(&container_path).unwrap();
    assert!(session.work_dir.exists());

    // 5. Daten in der Arbeitskopie auslesen und vergleichen
    let (loaded_proj, loaded_binder) = ProjectIo::open_project(&session.work_dir).unwrap();
    assert_eq!(loaded_proj.title, "Epos");
    assert_eq!(loaded_proj.author, Some("Autor".into()));
    assert_eq!(loaded_proj.settings.default_language, "en-US");
    assert_eq!(loaded_binder.nodes.len(), binder.nodes.len());

    let loaded_doc = ProjectIo::load_miramark(&session.work_dir, &sc_id).unwrap();
    assert_eq!(loaded_doc.body, "Der Fluss strömte unaufhaltsam.");

    let loaded_meta = ProjectIo::load_document_meta(&session.work_dir, &sc_id)
        .unwrap()
        .unwrap();
    assert_eq!(loaded_meta.synopsis, "Eine kurze Rast am Ufer.");
    assert_eq!(loaded_meta.keywords, vec!["Fluss", "Reise"]);

    // 6. Änderung in Session durchführen und speichern
    std::thread::sleep(std::time::Duration::from_millis(60));
    let mut updated_doc = loaded_doc;
    updated_doc.body = "Der Fluss strömte wild und unaufhaltsam.".into();
    ProjectIo::save_miramark(&session.work_dir, &sc_id, &updated_doc).unwrap();
    std::thread::sleep(std::time::Duration::from_millis(10));
    assert!(SessionManager::has_unsaved_changes(&session));

    SessionManager::save_session(&mut session, &project.title).unwrap();
    assert!(!SessionManager::has_unsaved_changes(&session));

    // 7. Session schließen
    SessionManager::close_session(session, false, &project.title).unwrap();

    // 8. Container erneut an neuem Ort entpacken und verifizieren, dass Änderung persistent ist
    let unpack_target = temp.path().join("unpacked_verify");
    ContainerReader::unpack_file(&container_path, &unpack_target).unwrap();
    let reloaded_doc = ProjectIo::load_miramark(&unpack_target, &sc_id).unwrap();
    assert!(reloaded_doc.body.contains("wild und unaufhaltsam"));
}
