use super::markup::{self, Block};
use super::models::{CompileMetadata, CompileOptions, CompiledSection, SectionType};
use super::{
    CompileEngine, DocxGenerator, EpubGenerator, HtmlRenderer, RtfGenerator, TypstGenerator,
};
use std::io::{Cursor, Read};

fn section(html: &str) -> CompiledSection {
    let document = markup::parse_document(html);
    CompiledSection {
        id: "test-section".to_string(),
        title: "Testkapitel".to_string(),
        formatted_heading: "Kapitel 1: Testkapitel".to_string(),
        section_type: SectionType::Chapter,
        content: html.to_string(),
        word_count: document.word_count(),
        document,
        page_break_before: true,
    }
}

fn options() -> CompileOptions {
    let mut options = CompileOptions::default();
    options.metadata = CompileMetadata {
        title: "Testroman".to_string(),
        subtitle: Some("Untertitel".to_string()),
        author: "Erika Beispiel".to_string(),
        publisher: None,
        language: "de".to_string(),
        isbn: None,
        year: Some("2026".to_string()),
    };
    options
}

fn read_zip_entry(bytes: Vec<u8>, name: &str) -> String {
    let mut archive = zip::ZipArchive::new(Cursor::new(bytes)).expect("valid zip");
    let mut entry = archive.by_name(name).expect("zip entry exists");
    let mut content = String::new();
    entry.read_to_string(&mut content).expect("utf-8 entry");
    content
}

#[test]
fn html_preview_renders_structure_instead_of_tags() {
    let html = "<h2>Abschnitt</h2><p>Ein <strong>fetter</strong> Text mit \
                <code>&lt;b&gt;</code>.</p><ul><li>Punkt</li></ul>";
    let preview = HtmlRenderer::render(&[section(html)], &options(), None);

    assert!(preview.contains("<h2>Abschnitt</h2>"));
    assert!(preview.contains("<strong>fetter</strong>"));
    assert!(preview.contains("<code>&lt;b&gt;</code>"));
    assert!(preview.contains("<ul>"));
    assert!(!preview.contains("&lt;h2&gt;"));
    assert!(!preview.contains("&lt;p&gt;"));
}

#[test]
fn markdown_export_contains_no_html_markup() {
    let html = "<h2>Abschnitt</h2><p>Ein <strong>fetter</strong> Text.</p>\
                <ol start=\"2\"><li>Zweiter Punkt</li></ol>";
    let markdown = CompileEngine::render_markdown_export(&[section(html)], &options());

    assert!(markdown.contains("## Abschnitt"));
    assert!(markdown.contains("**fetter**"));
    assert!(markdown.contains("2. Zweiter Punkt"));
    assert!(!markdown.contains("<h2>"));
    assert!(!markdown.contains("<ol"));
}

#[test]
fn plain_text_export_contains_no_html_markup() {
    let html = "<h2>Abschnitt</h2><p>Ein <strong>fetter</strong> Text.</p>";
    let text = CompileEngine::render_plain_export(&[section(html)], &options());

    assert!(text.contains("Abschnitt"));
    assert!(text.contains("Ein fetter Text."));
    assert!(!text.contains("<h2>"));
    assert!(!text.contains("<strong>"));
}

#[test]
fn rtf_export_uses_semantic_formatting() {
    let html = "<h2>Abschnitt</h2><p>Ein <strong>fetter</strong> und <em>kursiver</em> \
                Text.</p><ul><li>Punkt</li></ul><pre><code>&lt;h1&gt;Code&lt;/h1&gt;</code></pre>";
    let rtf = RtfGenerator::build_rtf(&[section(html)], &options());

    assert!(rtf.contains("\\b fetter\\b0 "));
    assert!(rtf.contains("\\i kursiver\\i0 "));
    assert!(rtf.contains("\\u8226?"));
    assert!(rtf.contains("\\f2\\fs20 "));
    assert!(!rtf.contains("<h2>"));
    assert!(!rtf.contains("<strong>"));
    assert!(!rtf.contains("<pre>"));
}

#[test]
fn docx_export_uses_semantic_styles() {
    let html = "<h2>Abschnitt</h2><p>Ein <strong>fetter</strong> Text.</p><ul><li>Punkt</li></ul>";
    let mut output = Cursor::new(Vec::new());
    DocxGenerator::generate(&mut output, &[section(html)], &options()).expect("docx export");

    let document_xml = read_zip_entry(output.into_inner(), "word/document.xml");
    assert!(document_xml.contains("<w:pStyle w:val=\"Heading2\"/>"));
    assert!(document_xml.contains("<w:pStyle w:val=\"ListParagraph\"/>"));
    assert!(document_xml.contains("<w:b/>"));
    assert!(!document_xml.contains("&lt;h2&gt;"));
    assert!(!document_xml.contains("&lt;ul&gt;"));
}

#[test]
fn epub_export_uses_semantic_xhtml() {
    let html = "<h2>Abschnitt</h2><p>Ein <strong>fetter</strong> Text.</p>\
                <ul><li>Punkt</li></ul><blockquote><p>Zitat</p></blockquote>";
    let mut output = Cursor::new(Vec::new());
    EpubGenerator::generate(&mut output, &[section(html)], &options()).expect("epub export");

    let chapter = read_zip_entry(output.into_inner(), "OEBPS/chapter_001.xhtml");
    assert!(chapter.contains("<h2>Abschnitt</h2>"));
    assert!(chapter.contains("<strong>fetter</strong>"));
    assert!(chapter.contains("<ul>"));
    assert!(chapter.contains("<blockquote>"));
    assert!(!chapter.contains("&lt;h2&gt;"));
}

#[test]
fn typst_export_uses_semantic_markup() {
    let html = "<h2>Abschnitt</h2><p>Ein <strong>fetter</strong> Text mit \
                <code>&lt;b&gt;</code>.</p><ul><li>Punkt</li></ul>";
    let typst = TypstGenerator::generate(&[section(html)], &options());

    assert!(typst.contains("== Abschnitt"));
    assert!(typst.contains("#strong[fetter]"));
    assert!(typst.contains("#raw(\"<b>\")"), "Typst output:\n{typst}");
    assert!(typst.contains("- Punkt"));
    assert!(!typst.contains("<h2>Abschnitt</h2>"));
    assert!(!typst.contains("<strong>"));
}

#[test]
fn author_is_optional_in_all_export_formats() {
    let mut options = options();
    options.metadata.author.clear();

    let section = section("<p>Nur Text.</p>");
    let html = HtmlRenderer::render(std::slice::from_ref(&section), &options, None);
    assert!(!html.contains("von "));

    let mut docx_output = Cursor::new(Vec::new());
    DocxGenerator::generate(&mut docx_output, std::slice::from_ref(&section), &options)
        .expect("docx export");
    let docx = read_zip_entry(docx_output.into_inner(), "word/document.xml");
    assert!(!docx.contains("w:val=\"Author\""));

    let mut epub_output = Cursor::new(Vec::new());
    EpubGenerator::generate(&mut epub_output, std::slice::from_ref(&section), &options)
        .expect("epub export");
    let opf = read_zip_entry(epub_output.into_inner(), "OEBPS/content.opf");
    assert!(!opf.contains("<dc:creator>"));
}

#[test]
fn semantic_model_handles_nested_lists_and_quotes() {
    let document =
        markup::parse_document("<blockquote><p>Zitat</p><ul><li>Punkt</li></ul></blockquote>");

    let Block::Quote { blocks } = &document.blocks[0] else {
        panic!("expected quote");
    };
    assert!(matches!(blocks[0], Block::Paragraph { .. }));
    assert!(matches!(blocks[1], Block::List { .. }));
}
