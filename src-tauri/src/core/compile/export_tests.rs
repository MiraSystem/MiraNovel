use super::markup;
use super::models::{CompileMetadata, CompileOptions, CompiledSection, SectionType};
use super::validator::ExportValidator;
use super::{CompileEngine, DocxGenerator, EpubGenerator, RtfGenerator, TypstGenerator};
use std::fs;
use tempfile::tempdir;

fn build_regression_dataset() -> (Vec<CompiledSection>, CompileOptions) {
    let mut options = CompileOptions::default();
    options.metadata = CompileMetadata {
        title: "Kara Biber".to_string(),
        subtitle: Some("Ein anatolischer Roman".to_string()),
        author: "Kemal Tahir".to_string(),
        publisher: Some("MiraVerlag".to_string()),
        language: "de".to_string(),
        isbn: Some("978-3-16-148410-0".to_string()),
        year: Some("2026".to_string()),
    };

    let chapters_raw = [
        (
            "Kapitel 1: Der Aufbruch",
            SectionType::Chapter,
            "<h2>Der Aufbruch</h2>\
             <p>Die <strong>Sonne</strong> ging langsam über den Bergen auf. Es war <em>kühl</em>.</p>\
             <p>Türkische Sonderzeichen: <strong>Kara Biber</strong>, şafak vakti, çoban, yağmur, ılık rüzgâr.</p>\
             <ul><li>Erster Schritt</li><li>Zweiter Schritt mit Sonderzeichen: Größe &amp; Maß</li></ul>",
        ),
        (
            "Szene 1.1: Am Fluss",
            SectionType::Scene,
            "<p>Am Flussufer rasteten sie. Das Wasser floss träge dahin.</p>\
             <blockquote><p>„Wer rastet, der rostet“, murmelte der Alte.</p></blockquote>\
             <pre><code>&lt;div class=\"dialogue\"&gt;Wörtliches HTML im Code&lt;/div&gt;</code></pre>",
        ),
        (
            "Kapitel 2: Die Reise",
            SectionType::Chapter,
            "<h2>Die Reise</h2>\
             <p>Deutsche Umlaute im Härtetest: Äpfel, Übermut, Ölfarben und süße Grüße aus dem Schloß.</p>\
             <ol><li>Proviant prüfen</li><li>Pferde tränken</li></ol>",
        ),
        (
            "Kapitel 3: Das Ziel",
            SectionType::Chapter,
            "<h2>Das Ziel</h2>\
             <p>Schließlich erreichten sie das Ziel ihrer langen Reise.</p>\
             <p>Unicode-Interpunktion: Gedankenstrich — Anführungszeichen „MiraNovel“ und Ellipse … Ende.</p>",
        ),
    ];

    let sections: Vec<CompiledSection> = chapters_raw
        .iter()
        .enumerate()
        .map(|(i, (title, s_type, html))| {
            let doc = markup::parse_document(html);
            CompiledSection {
                id: format!("sec-{i}"),
                title: title.to_string(),
                formatted_heading: title.to_string(),
                section_type: s_type.clone(),
                content: html.to_string(),
                word_count: doc.word_count(),
                document: doc,
                page_break_before: matches!(s_type, SectionType::Chapter),
            }
        })
        .collect();

    (sections, options)
}

#[test]
fn test_regression_docx_valid_container_and_text() {
    let (sections, options) = build_regression_dataset();
    let dir = tempdir().expect("tempdir");
    let target = dir.path().join("Kara_Biber.docx");

    let mut file = fs::File::create(&target).expect("create file");
    DocxGenerator::generate(&mut file, &sections, &options).expect("generate docx");
    drop(file);

    ExportValidator::validate_docx(&target, Some("Kara Biber"))
        .expect("docx validation must succeed");
    ExportValidator::validate_docx(&target, Some("Türkische Sonderzeichen"))
        .expect("docx must contain special text");
    ExportValidator::validate_docx(&target, Some("Wörtliches HTML im Code"))
        .expect("docx must contain literal html snippet");
}

#[test]
fn test_regression_epub_valid_container_and_text() {
    let (sections, options) = build_regression_dataset();
    let dir = tempdir().expect("tempdir");
    let target = dir.path().join("Kara_Biber.epub");

    let mut file = fs::File::create(&target).expect("create file");
    EpubGenerator::generate(&mut file, &sections, &options).expect("generate epub");
    drop(file);

    ExportValidator::validate_epub(&target, Some("Kara Biber"))
        .expect("epub validation must succeed");
    ExportValidator::validate_epub(&target, Some("şafak vakti"))
        .expect("epub must contain special chars");
}

#[test]
fn test_regression_rtf_valid_structure_and_text() {
    let (sections, options) = build_regression_dataset();
    let dir = tempdir().expect("tempdir");
    let target = dir.path().join("Kara_Biber.rtf");

    let rtf_str = RtfGenerator::build_rtf(&sections, &options);
    fs::write(&target, rtf_str).expect("write rtf");

    ExportValidator::validate_rtf(&target, Some("Kara Biber"))
        .expect("rtf validation must succeed");
}

#[test]
fn test_regression_markdown_and_plain_clean_output() {
    let (sections, options) = build_regression_dataset();
    let dir = tempdir().expect("tempdir");

    let md_target = dir.path().join("Kara_Biber.md");
    let md_content = CompileEngine::render_markdown_export(&sections, &options);
    fs::write(&md_target, &md_content).expect("write md");
    ExportValidator::validate_markdown(&md_target, Some("Kara Biber")).expect("md valid");
    assert!(!md_content.contains("<h2>"));
    assert!(!md_content.contains("<strong>"));
    assert!(md_content.contains("**Sonne**"));
    assert!(md_content.contains("Wörtliches HTML"));

    let txt_target = dir.path().join("Kara_Biber.txt");
    let txt_content = CompileEngine::render_plain_export(&sections, &options);
    fs::write(&txt_target, &txt_content).expect("write txt");
    assert!(!txt_content.contains("<h2>"));
    assert!(!txt_content.contains("<strong>"));
    assert!(txt_content.contains("Kara Biber"));
}

#[test]
fn test_regression_typst_source_valid_markup() {
    let (sections, options) = build_regression_dataset();
    let dir = tempdir().expect("tempdir");
    let typ_target = dir.path().join("Kara_Biber.typ");

    let typst_str = TypstGenerator::generate(&sections, &options);
    fs::write(&typ_target, &typst_str).expect("write typst");

    ExportValidator::validate_typst_src(&typ_target, Some("Kara Biber")).expect("typ valid");
    assert!(typst_str.contains("#strong[Kara Biber]"));
    assert!(typst_str.contains("Wörtliches HTML im Code"));
}

#[test]
fn test_regression_rejects_markdown_disguised_as_binary_archive() {
    let dir = tempdir().expect("tempdir");
    let fake_docx = dir.path().join("Fake.docx");
    let fake_epub = dir.path().join("Fake.epub");
    let fake_rtf = dir.path().join("Fake.rtf");

    let raw_markdown = "# Kara Biber\n\nEin Text mit <p>Tags</p>";
    fs::write(&fake_docx, raw_markdown).expect("write fake docx");
    fs::write(&fake_epub, raw_markdown).expect("write fake epub");
    fs::write(&fake_rtf, raw_markdown).expect("write fake rtf");

    assert!(ExportValidator::validate_docx(&fake_docx, None).is_err());
    assert!(ExportValidator::validate_epub(&fake_epub, None).is_err());
    assert!(ExportValidator::validate_rtf(&fake_rtf, None).is_err());
}
