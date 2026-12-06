use super::manifest::ManifestParser;
use super::parser::ScrivenerImporter;
use super::rtf::RtfConverter;
use super::validation::ImportValidator;
use crate::core::io::ProjectIo;
use std::fs;
use tempfile::tempdir;

#[test]
fn test_rtf_numbers_in_control_words_do_not_leak() {
    let raw = r"{\rtf1\ansi\fs24\fi720\sa120 Ein sauberer Satz.\par}";
    let md = RtfConverter::to_markdown(raw);
    assert_eq!(md, "Ein sauberer Satz.");
    assert!(!md.contains("24"));
    assert!(!md.contains("720"));
    assert!(!md.contains("120"));
}

#[test]
fn test_rtf_cp1252_umlauts_and_quotes() {
    let raw = r"{\rtf1\ansi \'e4\'f6\'fc \'df \'93Schlaue Zitate\'94}";
    let md = RtfConverter::to_markdown(raw);
    assert!(md.contains("äöü"));
    assert!(md.contains("ß"));
    assert!(md.contains("“Schlaue Zitate”"));
}

#[test]
fn test_rtf_unicode_escapes() {
    // \u228 = ä, \u252 = ü
    let raw = r"{\rtf1\ansi\uc1 \u228?pfel und \u252?berleben}";
    let md = RtfConverter::to_markdown(raw);
    assert!(md.contains("äpfel"));
    assert!(md.contains("überleben"));
    assert!(!md.contains('?'));
}

#[test]
fn test_rtf_bold_and_italic_markdown() {
    let raw = r"{\rtf1\ansi Normaler \b Fetter Text\b0  und \i Kursiver Text\i0 .}";
    let md = RtfConverter::to_markdown(raw);
    assert!(md.contains("**Fetter Text**"));
    assert!(md.contains("*Kursiver Text*"));
}

#[test]
fn test_manifest_ordering_preserves_parent_child() {
    let dir = tempdir().unwrap();
    let manifest_path = dir.path().join("project.scrivx");
    let xml = r#"<?xml version="1.0" encoding="UTF-8"?>
<ScrivenerProject Version="2.0">
    <Binder>
        <BinderItem ID="0" Type="Folder"><Title>Draft</Title>
            <Children>
                <BinderItem ID="1" Type="Folder"><Title>Kapitel 1</Title>
                    <Children>
                        <BinderItem ID="2" Type="Text"><Title>Szene 1</Title></BinderItem>
                    </Children>
                </BinderItem>
            </Children>
        </BinderItem>
    </Binder>
</ScrivenerProject>"#;
    fs::write(&manifest_path, xml).unwrap();

    let items = ManifestParser::parse_manifest(&manifest_path).unwrap();
    assert_eq!(items.len(), 3);
    assert_eq!(items[0].title, "Draft");
    assert_eq!(items[1].title, "Kapitel 1");
    assert_eq!(items[2].title, "Szene 1");

    assert_eq!(items[0].parent_id, None);
    assert_eq!(items[1].parent_id, Some("0".to_string()));
    assert_eq!(items[2].parent_id, Some("1".to_string()));

    assert!(items[0].order_index < items[1].order_index);
    assert!(items[1].order_index < items[2].order_index);
}

#[test]
fn test_collision_free_directory_generation() {
    let dir = tempdir().unwrap();
    let base = "MeinRoman";

    let target1 = ImportValidator::find_available_target_dir(dir.path(), base);
    assert_eq!(target1.file_name().unwrap(), "MeinRoman.miranovel");
    fs::create_dir_all(&target1).unwrap();

    let target2 = ImportValidator::find_available_target_dir(dir.path(), base);
    assert_eq!(target2.file_name().unwrap(), "MeinRoman (1).miranovel");
}

#[test]
fn test_full_scrivener_atomic_import() {
    let dir = tempdir().unwrap();
    let scriv_path = dir.path().join("DerRoman.scriv");
    let data_dir = scriv_path.join("Files").join("Data").join("10");
    fs::create_dir_all(&data_dir).unwrap();

    let xml = r#"<?xml version="1.0" encoding="UTF-8"?>
<ScrivenerProject Version="2.0">
    <Binder>
        <BinderItem ID="0" Type="DraftFolder"><Title>Manuskript</Title>
            <Children>
                <BinderItem ID="10" Type="Text"><Title>Erste Szene</Title>
                    <MetaData>
                        <IncludeInCompile>Yes</IncludeInCompile>
                        <Status>In Arbeit</Status>
                    </MetaData>
                </BinderItem>
            </Children>
        </BinderItem>
    </Binder>
</ScrivenerProject>"#;
    fs::write(scriv_path.join("project.scrivx"), xml).unwrap();
    fs::write(
        data_dir.join("content.rtf"),
        r"{\rtf1\ansi\fs24 Es war einmal im \'d6siland.}",
    )
    .unwrap();
    fs::write(data_dir.join("synopsis.txt"), "Held startet Reise.").unwrap();

    let target_dir = dir.path().join("output");
    let imported_dir = ScrivenerImporter::import(&scriv_path, &target_dir).unwrap();

    assert!(imported_dir.exists());
    assert!(imported_dir.join("project.json").exists());
    assert!(imported_dir.join("binder.json").exists());

    let (_, binder) = ProjectIo::open_project(&imported_dir).unwrap();
    assert_eq!(binder.nodes.len(), 2);

    let text_node = binder
        .nodes
        .iter()
        .find(|n| n.title == "Erste Szene")
        .unwrap();
    assert_eq!(text_node.order, 2000);

    let miramark = ProjectIo::load_miramark(&imported_dir, &text_node.id).unwrap();
    assert!(miramark.body.contains("Ösiland"));
    assert!(!miramark.body.contains("24"));

    let meta = ProjectIo::load_document_meta(&imported_dir, &text_node.id)
        .unwrap()
        .unwrap();
    assert_eq!(meta.synopsis, "Held startet Reise.");
    assert_eq!(meta.status, Some("In Arbeit".to_string()));
}
