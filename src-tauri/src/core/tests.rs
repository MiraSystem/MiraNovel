#[cfg(test)]
mod tests {
    use crate::core::backup::BackupManager;
    use crate::core::cache::IndexDb;
    use crate::core::importers::ScrivenerImporter;
    use crate::core::importers::scrivener::rtf::RtfConverter;
    use crate::core::io::atomic::{read_to_string, write_atomic_str};
    use crate::core::io::{CodexIo, ProjectIo, SnapshotIo};
    use crate::core::models::{
        CodexCategory, CodexEntry, DocumentFrontmatter, DocumentMeta, ParsedMiraMark,
    };
    use chrono::Utc;
    use std::collections::HashMap;
    use tempfile::tempdir;

    #[test]
    fn test_atomic_write_and_read() {
        let dir = tempdir().unwrap();
        let file_path = dir.path().join("atomic_test.txt");

        write_atomic_str(&file_path, "Inhalt 1").unwrap();
        assert_eq!(read_to_string(&file_path).unwrap(), "Inhalt 1");

        write_atomic_str(&file_path, "Inhalt 2 überschrieben").unwrap();
        assert_eq!(
            read_to_string(&file_path).unwrap(),
            "Inhalt 2 überschrieben"
        );

        let entries: Vec<_> = std::fs::read_dir(dir.path())
            .unwrap()
            .map(|r| r.unwrap().file_name().to_string_lossy().to_string())
            .collect();
        assert_eq!(entries, vec!["atomic_test.txt"]);
    }

    #[test]
    fn test_miramark_parsing_and_serializing() {
        let frontmatter = DocumentFrontmatter {
            id: "01TESTID000000000000000001".to_string(),
            language: "de-DE".to_string(),
            updated_at: Utc::now(),
            word_count: 42,
            char_count: 250,
        };
        let body = "# Kapitel 1\n\nDas ist ein Testabsatz mit {>>Kritik<<} und [[Link]].";
        let original = ParsedMiraMark {
            frontmatter,
            body: body.to_string(),
        };

        let serialized = original.serialize().unwrap();
        let parsed = ParsedMiraMark::parse(&serialized).expect("Sollte parsebar sein");

        assert_eq!(parsed.frontmatter.id, original.frontmatter.id);
        assert_eq!(parsed.frontmatter.language, "de-DE");
        assert_eq!(parsed.body.trim(), original.body.trim());
    }

    #[test]
    fn test_create_and_open_project() {
        let dir = tempdir().unwrap();
        let project_path =
            ProjectIo::create_project(dir.path(), "Mein Testroman", Some("Kemal".into())).unwrap();

        assert!(project_path.exists());
        assert!(project_path.join("docs").exists());
        assert!(project_path.join("codex").exists());
        assert!(project_path.join("project.json").exists());
        assert!(project_path.join("binder.json").exists());

        let (project, binder) = ProjectIo::open_project(&project_path).unwrap();
        assert_eq!(project.title, "Mein Testroman");
        assert_eq!(project.author, Some("Kemal".to_string()));
        assert_eq!(project.settings.default_language, "de-DE");
        assert!(!binder.nodes.is_empty());

        // Standardstruktur: Manuskript > Kapitel 1 (Ordner) > Szene 1 (Text) & Kapitel 2 (Ordner) > Szene 1 (Text)
        let manuscript = binder
            .nodes
            .iter()
            .find(|n| n.title == "Manuskript" && n.parent_id.is_none())
            .expect("Manuskript-Wurzel fehlt");

        let chapter1 = binder
            .nodes
            .iter()
            .find(|n| {
                n.parent_id.as_deref() == Some(manuscript.id.as_str()) && n.title == "Kapitel 1"
            })
            .expect("Kapitel 1 fehlt");
        assert_eq!(chapter1.node_type, crate::core::models::NodeType::Folder);
        assert_eq!(chapter1.icon.as_deref(), Some("book-open"));

        let scene1 = binder
            .nodes
            .iter()
            .find(|n| n.parent_id.as_deref() == Some(chapter1.id.as_str()) && n.title == "Szene 1")
            .expect("Szene 1 in Kapitel 1 fehlt");
        assert_eq!(scene1.node_type, crate::core::models::NodeType::Text);
        assert_eq!(scene1.icon.as_deref(), Some("file-text"));

        let chapter2 = binder
            .nodes
            .iter()
            .find(|n| {
                n.parent_id.as_deref() == Some(manuscript.id.as_str()) && n.title == "Kapitel 2"
            })
            .expect("Kapitel 2 fehlt");
        assert_eq!(chapter2.node_type, crate::core::models::NodeType::Folder);
        assert_eq!(chapter2.icon.as_deref(), Some("book-open"));

        let scene2 = binder
            .nodes
            .iter()
            .find(|n| n.parent_id.as_deref() == Some(chapter2.id.as_str()) && n.title == "Szene 1")
            .expect("Szene 1 in Kapitel 2 fehlt");
        assert_eq!(scene2.node_type, crate::core::models::NodeType::Text);
        assert_eq!(scene2.icon.as_deref(), Some("file-text"));

        // Beide Szenen müssen als leere Dokumente vorliegen
        let doc1 = ProjectIo::load_miramark(&project_path, &scene1.id).unwrap();
        assert!(doc1.body.trim().is_empty());
        let doc2 = ProjectIo::load_miramark(&project_path, &scene2.id).unwrap();
        assert!(doc2.body.trim().is_empty());

        // Keine Figuren und keine Orte in neuem Projekt
        let characters_root = binder
            .nodes
            .iter()
            .find(|n| n.title == "Figuren & Charaktere")
            .expect("Figuren-Ordner fehlt");
        let has_child_characters = binder
            .nodes
            .iter()
            .any(|n| n.parent_id.as_deref() == Some(characters_root.id.as_str()));
        assert!(
            !has_child_characters,
            "Neues Projekt darf keine vorgegebenen Figuren enthalten"
        );

        let world_root = binder
            .nodes
            .iter()
            .find(|n| n.title == "Weltenbau & Schauplätze")
            .expect("Weltenbau-Ordner fehlt");
        let has_child_world = binder
            .nodes
            .iter()
            .any(|n| n.parent_id.as_deref() == Some(world_root.id.as_str()));
        assert!(
            !has_child_world,
            "Neues Projekt darf keine vorgegebenen Orte enthalten"
        );

        let codex_entries = CodexIo::list_entries(&project_path).unwrap();
        assert!(
            codex_entries.is_empty(),
            "Codex muss in leerem Projekt leer sein"
        );

        // Auch über direkt angeklickte project.json oder Unterordner öffnen
        let via_file = ProjectIo::open_project(&project_path.join("project.json")).unwrap();
        assert_eq!(via_file.0.title, "Mein Testroman");

        let via_subdir = ProjectIo::open_project(&project_path.join("docs")).unwrap();
        assert_eq!(via_subdir.0.title, "Mein Testroman");
    }

    #[test]
    fn test_compile_heading_without_duplicated_chapter_number() {
        let dir = tempdir().unwrap();
        let project_path = ProjectIo::create_project(dir.path(), "Heading Test", None).unwrap();
        let (_, binder) = ProjectIo::open_project(&project_path).unwrap();

        let mut contents = HashMap::new();
        for node in &binder.nodes {
            if node.node_type == crate::core::models::NodeType::Text {
                contents.insert(node.id.clone(), "Text".to_string());
            }
        }

        let options = crate::core::compile::models::CompileOptions::default();
        let sections = crate::core::compile::pipeline::CompilePipeline::build_sections(
            &binder.nodes,
            &contents,
            &options,
        );

        // "Kapitel 1" darf nicht zu "Kapitel 1: Kapitel 1" werden
        assert!(
            sections
                .iter()
                .all(|s| !s.formatted_heading.contains("Kapitel 1: Kapitel 1"))
        );
        assert!(sections.iter().any(|s| s.formatted_heading == "Kapitel 1"));
    }

    #[test]
    fn test_document_save_and_load() {
        let dir = tempdir().unwrap();
        let project_path = ProjectIo::create_project(dir.path(), "Dokument Test", None).unwrap();
        let (_, binder) = ProjectIo::open_project(&project_path).unwrap();

        let first_node = binder
            .nodes
            .iter()
            .find(|n| n.node_type == crate::core::models::NodeType::Text)
            .unwrap();

        let frontmatter = DocumentFrontmatter {
            id: first_node.id.clone(),
            language: "de-DE".to_string(),
            updated_at: Utc::now(),
            word_count: 100,
            char_count: 600,
        };
        let parsed = ParsedMiraMark {
            frontmatter,
            body: "Überarbeiteter Textinhalt.".to_string(),
        };
        ProjectIo::save_miramark(&project_path, &first_node.id, &parsed).unwrap();

        let mut meta = DocumentMeta::new(&first_node.id);
        meta.synopsis = "Spannender Einstieg".to_string();
        meta.keywords = vec!["Prolog".to_string(), "Spannung".to_string()];
        ProjectIo::save_document_meta(&project_path, &first_node.id, &meta).unwrap();

        let loaded_doc = ProjectIo::load_miramark(&project_path, &first_node.id).unwrap();
        assert_eq!(loaded_doc.body.trim(), "Überarbeiteter Textinhalt.");

        let loaded_meta = ProjectIo::load_document_meta(&project_path, &first_node.id)
            .unwrap()
            .unwrap();
        assert_eq!(loaded_meta.synopsis, "Spannender Einstieg");
        assert_eq!(loaded_meta.keywords, vec!["Prolog", "Spannung"]);
    }

    #[test]
    fn test_backup_and_restore() {
        let dir = tempdir().unwrap();
        let project_path = ProjectIo::create_project(dir.path(), "Backup Test", None).unwrap();
        let backup_dir = dir.path().join("backups");

        let zip_path = BackupManager::create_backup(&project_path, Some(&backup_dir), 5).unwrap();
        assert!(zip_path.exists());

        let restore_target = dir.path().join("restored");
        let restored_path = BackupManager::restore_backup(&zip_path, &restore_target).unwrap();
        assert!(restored_path.join("project.json").exists());
        assert!(restored_path.join("binder.json").exists());

        // Zweite Wiederherstellung im selben Zielordner erzeugt einen kollisionsfreien Ordner
        let restored_path2 = BackupManager::restore_backup(&zip_path, &restore_target).unwrap();
        assert!(restored_path2.exists());
        assert_ne!(restored_path, restored_path2);
    }

    #[test]
    fn test_backup_pruning_matches_project_only() {
        let dir = tempdir().unwrap();
        let p1 = ProjectIo::create_project(dir.path(), "Projekt A", None).unwrap();
        let p2 = ProjectIo::create_project(dir.path(), "Projekt B", None).unwrap();
        let backup_dir = dir.path().join("shared_backups");

        // Erstelle 3 Backups für A mit max 2
        let _a1 = BackupManager::create_backup(&p1, Some(&backup_dir), 2).unwrap();
        let _a2 = BackupManager::create_backup(&p1, Some(&backup_dir), 2).unwrap();
        let _a3 = BackupManager::create_backup(&p1, Some(&backup_dir), 2).unwrap();

        // Erstelle 1 Backup für B
        let _b1 = BackupManager::create_backup(&p2, Some(&backup_dir), 2).unwrap();

        let entries: Vec<_> = std::fs::read_dir(&backup_dir)
            .unwrap()
            .map(|r| r.unwrap().file_name().to_string_lossy().to_string())
            .collect();

        let a_count = entries
            .iter()
            .filter(|n| n.starts_with("Projekt A"))
            .count();
        let b_count = entries
            .iter()
            .filter(|n| n.starts_with("Projekt B"))
            .count();

        assert_eq!(
            a_count, 2,
            "Projekt A sollte auf maximal 2 Archive beschränkt sein"
        );
        assert_eq!(
            b_count, 1,
            "Projekt B darf nicht durch Bereinigung von Projekt A gelöscht werden"
        );
    }

    #[test]
    fn test_index_db_and_search() {
        let dir = tempdir().unwrap();
        let project_path = ProjectIo::create_project(dir.path(), "Search Test", None).unwrap();

        let db = IndexDb::open_or_create(&project_path).unwrap();
        db.index_document(
            "doc1",
            "Kapitel 1: Sturm",
            "Der Wind peitschte unbarmherzig gegen die Scheiben der alten Hütte.",
            10,
            68,
        )
        .unwrap();

        let results = db.search("Wind").unwrap();
        assert_eq!(results.len(), 1);
        assert_eq!(results[0].title, "Kapitel 1: Sturm");
    }

    #[test]
    fn test_codex_save_and_list() {
        let dir = tempdir().unwrap();
        let project_path = ProjectIo::create_project(dir.path(), "Codex Test", None).unwrap();

        let mut character = CodexEntry::new("Kommissar Kemal", CodexCategory::Character);
        character.frontmatter.aliases = vec!["Kemal".into(), "Der Ermittler".into()];
        character.body = "Leitet die Mordkommission in Hamburg.".into();
        CodexIo::save_entry(&project_path, &character).unwrap();

        let entries = CodexIo::list_entries(&project_path).unwrap();
        assert_eq!(entries.len(), 1);
        assert_eq!(entries[0].frontmatter.name, "Kommissar Kemal");

        let loaded = CodexIo::load_entry(&project_path, &character.frontmatter.id).unwrap();
        assert_eq!(loaded.body, "Leitet die Mordkommission in Hamburg.");
    }

    #[test]
    fn test_rtf_converter() {
        let rtf = r"{\rtf1\ansi\deff0{\fonttbl{\f0 Times New Roman;}}Dies ist \b fetter\b0  Text.\par Ein neuer Absatz mit Umlauten: Gr\u252?e aus K\u246?ln.}";
        let md = RtfConverter::to_markdown(rtf);
        assert!(md.contains("Dies ist"));
        assert!(md.contains("fetter"));
        assert!(md.contains("Ein neuer Absatz"));
    }

    #[test]
    fn test_scrivener_import() {
        let dir = tempdir().unwrap();
        let scriv_path = dir.path().join("MeinManuskript.scriv");
        let data_dir = scriv_path.join("Files").join("Data").join("10");
        std::fs::create_dir_all(&data_dir).unwrap();

        let xml = r#"<?xml version="1.0" encoding="UTF-8"?>
<ScrivenerProject Version="2.0">
    <Binder>
        <BinderItem ID="0" Type="Folder"><Title>Draft</Title>
            <Children>
                <BinderItem ID="10" Type="Text"><Title>Erstes Kapitel</Title></BinderItem>
            </Children>
        </BinderItem>
    </Binder>
</ScrivenerProject>"#;
        std::fs::write(scriv_path.join("project.scrivx"), xml).unwrap();
        std::fs::write(
            data_dir.join("content.rtf"),
            r"{\rtf1\ansi Es begann am Fluss.}",
        )
        .unwrap();

        let target_dir = dir.path().join("output");
        let imported = ScrivenerImporter::import(&scriv_path, &target_dir).unwrap();

        assert!(imported.exists());
        assert!(imported.join("project.json").exists());
        assert!(imported.join("binder.json").exists());

        let (_, binder) = ProjectIo::open_project(&imported).unwrap();
        assert_eq!(binder.nodes.len(), 2);
        let titles: Vec<_> = binder.nodes.iter().map(|n| n.title.as_str()).collect();
        assert!(titles.contains(&"Draft"));
        assert!(titles.contains(&"Erstes Kapitel"));
    }

    #[test]
    fn test_snapshot_lifecycle() {
        let dir = tempdir().unwrap();
        let project_path = ProjectIo::create_project(dir.path(), "Snapshot Test", None).unwrap();
        let (_, binder) = ProjectIo::open_project(&project_path).unwrap();
        let text_node = binder
            .nodes
            .iter()
            .find(|n| n.node_type == crate::core::models::NodeType::Text)
            .unwrap();

        // 1. Snapshot erstellen
        let snap1 =
            SnapshotIo::create_snapshot(&project_path, &text_node.id, Some("Erste Fassung".into()))
                .unwrap();
        assert_eq!(snap1.description, Some("Erste Fassung".into()));

        // 2. Dokument modifizieren
        std::thread::sleep(std::time::Duration::from_millis(10));
        let mut doc = ProjectIo::load_miramark(&project_path, &text_node.id).unwrap();
        doc.body = "Völlig veränderter Text für Version 2.".into();
        ProjectIo::save_miramark(&project_path, &text_node.id, &doc).unwrap();

        // 3. Zweiter Snapshot
        let _ = SnapshotIo::create_snapshot(
            &project_path,
            &text_node.id,
            Some("Zweite Fassung".into()),
        )
        .unwrap();

        let list = SnapshotIo::list_snapshots(&project_path, &text_node.id).unwrap();
        assert_eq!(list.len(), 2);

        // 4. Rollback auf Snapshot 1
        SnapshotIo::restore_snapshot(&project_path, &text_node.id, &snap1.timestamp).unwrap();
        let restored = ProjectIo::load_miramark(&project_path, &text_node.id).unwrap();
        // Neue Projekte starten mit leerem Dokument -> nach dem Rollback ist der
        // Ausgangszustand (leer) wiederhergestellt, nicht der geaenderte Text.
        assert!(!restored.body.contains("Völlig veränderter Text"));
        assert!(restored.body.trim().is_empty());
    }
}
