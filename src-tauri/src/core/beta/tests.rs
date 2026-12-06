use super::manager::*;
use crate::core::ProjectIo;
use crate::core::compile::models::{CompileMetadata, CompileOptions, CompilePreset, TargetFormat};
use crate::core::models::{
    BinderNode, DocumentFrontmatter, NodeType, ParsedMiraMark, Project, ProjectSettings,
};
use std::collections::HashMap;
use std::fs;
use tempfile::tempdir;

#[test]
fn test_export_and_import_beta_package() {
    let temp_proj = tempdir().unwrap();
    let proj_dir = temp_proj.path();

    let project = Project {
        format_version: 1,
        id: "proj_test_123".to_string(),
        title: "Test Roman".to_string(),
        subtitle: None,
        author: Some("Test Autor".to_string()),
        created_at: chrono::Utc::now(),
        updated_at: chrono::Utc::now(),
        settings: ProjectSettings::default(),
        labels: Vec::new(),
        statuses: Vec::new(),
    };
    ProjectIo::create_project_in_existing_dir(proj_dir, &project.title, project.author.clone())
        .unwrap();

    let (_, mut b) = ProjectIo::open_project(proj_dir).unwrap();
    b.nodes.clear();

    let node1 = BinderNode {
        id: "n_chap_1".to_string(),
        parent_id: None,
        order: 1,
        node_type: NodeType::Text,
        title: "Kapitel Eins".to_string(),
        icon: None,
        label_id: None,
        status_id: None,
        include_in_compile: true,
        section_type: None,
    };
    b.nodes.push(node1.clone());
    ProjectIo::save_binder(proj_dir, &b).unwrap();

    let doc = ParsedMiraMark {
        frontmatter: DocumentFrontmatter {
            id: node1.id.clone(),
            language: "de-DE".to_string(),
            updated_at: chrono::Utc::now(),
            word_count: 5,
            char_count: 25,
        },
        body: "Dies ist der erste Satz.".to_string(),
    };
    ProjectIo::save_miramark(proj_dir, &node1.id, &doc).unwrap();

    let export_dir = tempdir().unwrap();
    let zip_file = export_dir.path().join("beta_test.zip");

    let options = CompileOptions {
        format: TargetFormat::Epub3,
        preset: CompilePreset::EbookEpub,
        metadata: CompileMetadata::default(),
        filter_included_only: true,
        excluded_node_ids: Vec::new(),
        scene_separator: "* * *".to_string(),
        section_layouts: HashMap::new(),
    };

    let export_res = export_beta_package_internal(
        proj_dir,
        options,
        &zip_file,
        Some("Erika Musterleserin".to_string()),
    )
    .unwrap();

    assert_eq!(export_res.chapters, 1);
    assert!(zip_file.exists());

    // ZIP Inhalt prüfen
    let file = fs::File::open(&zip_file).unwrap();
    let mut archive = zip::ZipArchive::new(file).unwrap();
    assert!(archive.by_name("manuskript.epub").is_ok());
    assert!(archive.by_name("LIESMICH.txt").is_ok());
    assert!(archive.by_name("feedback.md").is_ok());
    assert!(archive.by_name("beta-manifest.json").is_ok());

    // Feedback-Import simulieren
    let feedback_file = export_dir.path().join("feedback.md");
    let feedback_content = r#"
# Beta-Feedback – Test Roman

Leser: Erika Musterleserin
Datum: 2026-10-30

## [n_chap_1] Kapitel Eins

Das war ein sehr spannender Einstieg! Mehr Tempo gewünscht.

## [invalid_node_id_or_traversal/../../etc] Falscher Header
Sollte ignoriert werden.
"#;
    fs::write(&feedback_file, feedback_content).unwrap();

    let import_res = import_beta_feedback_internal(proj_dir, &feedback_file).unwrap();
    assert_eq!(import_res.imported_entries, 1);
    assert_eq!(import_res.skipped_unknown, 1);

    let list = list_beta_feedback_internal(proj_dir).unwrap();
    assert_eq!(list.len(), 1);
    assert_eq!(list[0].reader.as_deref(), Some("Erika Musterleserin"));
    assert_eq!(list[0].entries.len(), 1);
    assert_eq!(list[0].entries[0].node_id, "n_chap_1");
    assert!(
        list[0].entries[0]
            .text
            .contains("Das war ein sehr spannender Einstieg")
    );
}
