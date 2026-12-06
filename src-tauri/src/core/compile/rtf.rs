use super::markup::{Block, Inline};
use super::models::{CompileOptions, CompiledSection, SectionType};
use crate::core::error::CoreResult;
use std::io::Write;

/// Escaped ein Zeichen für RTF.
/// Sonderzeichen wie \ { } werden mit Backslash maskiert.
/// Nicht-ASCII-Zeichen werden als Unicode-Escape `\uN?` ausgegeben.
pub fn escape_rtf(ch: char) -> String {
    match ch {
        '\\' => "\\\\".to_string(),
        '{' => "\\{".to_string(),
        '}' => "\\}".to_string(),
        '\n' => "\\par ".to_string(),
        '\r' => String::new(),
        '\t' => "\\tab ".to_string(),
        c if c.is_ascii() => c.to_string(),
        // Nicht-ASCII: \u<codepoint>?
        c => format!("\\u{}?", c as u32),
    }
}

/// Escaped einen vollständigen String für RTF.
pub fn escape_str(text: &str) -> String {
    let mut out = String::with_capacity(text.len() * 2);
    for ch in text.chars() {
        out.push_str(&escape_rtf(ch));
    }
    out
}

/// Konvertiert einen reinen Text-String in ein minimales RTF-Dokument.
pub fn text_to_rtf(text: &str) -> String {
    let body = escape_str(text);
    format!(
        r#"{{\rtf1\ansi\deff0
{{\fonttbl{{\f0\fswiss\fcharset0 Arial;}}}}
{{\colortbl;\red0\green0\blue0;}}
\pard\plain\f0\fs24
{body}
}}"#
    )
}

/// Robuster Generator zur Erstellung vollständiger RTF-Manuskript-Dateien.
pub struct RtfGenerator;

impl RtfGenerator {
    pub fn generate<W: Write>(
        mut writer: W,
        sections: &[CompiledSection],
        options: &CompileOptions,
    ) -> CoreResult<()> {
        let rtf = Self::build_rtf(sections, options);
        writer.write_all(rtf.as_bytes())?;
        Ok(())
    }

    pub fn build_rtf(sections: &[CompiledSection], options: &CompileOptions) -> String {
        let mut doc = String::with_capacity(32768);
        doc.push_str(
            "{\\rtf1\\ansi\\deff0\n\
            {\\fonttbl{\\f0\\froman\\fcharset0 Times New Roman;}{\\f1\\fswiss\\fcharset0 Arial;}{\\f2\\fmodern\\fcharset0 Courier New;}}\n\
            {\\colortbl;\\red0\\green0\\blue0;\\red128\\green128\\blue128;}\n",
        );

        let meta = &options.metadata;
        if !meta.title.is_empty() {
            doc.push_str(&format!(
                "\\pard\\qc\\f1\\b\\fs40 {}\\b0\\f0\\fs24\\par\\par\n",
                escape_str(&meta.title)
            ));
            if let Some(sub) = meta.subtitle.as_deref().filter(|s| !s.is_empty()) {
                doc.push_str(&format!(
                    "\\pard\\qc\\f1\\i\\fs28 {}\\i0\\f0\\fs24\\par\\par\n",
                    escape_str(sub)
                ));
            }
            if !meta.author.is_empty() {
                doc.push_str(&format!(
                    "\\pard\\qc\\f0\\fs24 von {}\\par\\par\\page\n",
                    escape_str(&meta.author)
                ));
            }
        }

        for section in sections {
            if section.page_break_before && section.section_type != SectionType::Scene {
                doc.push_str("\\page\n");
            }

            match section.section_type {
                SectionType::Chapter | SectionType::FrontMatter | SectionType::BackMatter => {
                    if !section.formatted_heading.trim().is_empty() {
                        doc.push_str(&format!(
                            "\\pard\\qc\\f1\\b\\fs32 {}\\b0\\f0\\fs24\\par\\par\n",
                            escape_str(&section.formatted_heading)
                        ));
                    }
                }
                SectionType::Scene => {
                    let sep = if options.scene_separator.trim().is_empty() {
                        "* * *"
                    } else {
                        &options.scene_separator
                    };
                    doc.push_str(&format!(
                        "\\pard\\qc\\f0\\fs24 {}\\par\\par\n",
                        escape_str(sep)
                    ));
                }
                SectionType::BookTitle => {}
            }

            let document = section.document();
            Self::render_blocks(&document.blocks, options, &mut doc);
        }

        doc.push('}');
        doc
    }

    fn render_blocks(blocks: &[Block], options: &CompileOptions, doc: &mut String) {
        for block in blocks {
            match block {
                Block::Paragraph { content } => {
                    doc.push_str(&format!(
                        "\\pard\\qj\\fi720\\sl360\\slmult1 {}\\par\n",
                        Self::render_inlines(content)
                    ));
                }
                Block::Heading { level, content } => {
                    let size = match level {
                        1 => 32,
                        2 => 28,
                        3 => 26,
                        _ => 24,
                    };
                    doc.push_str(&format!(
                        "\\pard\\ql\\f1\\b\\fs{size} {}\\b0\\f0\\fs24\\par\\par\n",
                        Self::render_inlines(content)
                    ));
                }
                Block::List {
                    ordered,
                    start,
                    items,
                } => {
                    for (index, item) in items.iter().enumerate() {
                        let prefix = if *ordered {
                            format!("{}. ", start + index as u64)
                        } else {
                            "\\u8226?\\tab ".to_string()
                        };
                        let mut first = true;
                        for nested in item {
                            match nested {
                                Block::Paragraph { content } => {
                                    let mut rendered = prefix.clone();
                                    rendered.push_str(&Self::render_inlines(content));
                                    doc.push_str(&format!(
                                        "\\pard\\qj\\li720\\fi-360\\sl360\\slmult1 {}\\par\n",
                                        rendered
                                    ));
                                }
                                _ => {
                                    if first {
                                        doc.push_str(&format!(
                                            "\\pard\\qj\\li720\\sl360\\slmult1 {}\\par\n",
                                            prefix
                                        ));
                                    }
                                    Self::render_blocks(std::slice::from_ref(nested), options, doc);
                                }
                            }
                            first = false;
                        }
                    }
                }
                Block::Quote { blocks } => {
                    for nested in blocks {
                        if let Block::Paragraph { content } = nested {
                            doc.push_str(&format!(
                                "\\pard\\qj\\li720\\ri720\\i {}\\i0\\par\n",
                                Self::render_inlines(content)
                            ));
                        } else {
                            Self::render_blocks(std::slice::from_ref(nested), options, doc);
                        }
                    }
                }
                Block::CodeBlock { text } => {
                    let escaped = escape_str(text).replace("\\par ", "\\line ");
                    doc.push_str(&format!(
                        "\\pard\\ql\\f2\\fs20 {}\\f0\\fs24\\par\n",
                        escaped
                    ));
                }
                Block::ThematicBreak => {
                    let separator = if options.scene_separator.trim().is_empty() {
                        "* * *"
                    } else {
                        &options.scene_separator
                    };
                    doc.push_str(&format!(
                        "\\pard\\qc\\f0\\fs24 {}\\par\\par\n",
                        escape_str(separator)
                    ));
                }
            }
        }
    }

    fn render_inlines(inlines: &[Inline]) -> String {
        let mut output = String::new();
        for inline in inlines {
            match inline {
                Inline::Text { text } => output.push_str(&escape_str(text)),
                Inline::Bold { content } => {
                    output.push_str("\\b ");
                    output.push_str(&Self::render_inlines(content));
                    output.push_str("\\b0 ");
                }
                Inline::Italic { content } => {
                    output.push_str("\\i ");
                    output.push_str(&Self::render_inlines(content));
                    output.push_str("\\i0 ");
                }
                Inline::Code { text } => {
                    output.push_str("\\f2 ");
                    output.push_str(&escape_str(text));
                    output.push_str("\\f0 ");
                }
                Inline::Link { href, content } => {
                    output.push_str(&Self::render_inlines(content));
                    if !href.is_empty() {
                        output.push_str(" (");
                        output.push_str(&escape_str(href));
                        output.push(')');
                    }
                }
                Inline::LineBreak => output.push_str("\\line "),
            }
        }
        output
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_einfacher_text() {
        let rtf = text_to_rtf("Hallo Welt");
        assert!(rtf.contains("Hallo Welt"));
        assert!(rtf.starts_with("{\\rtf1"));
    }

    #[test]
    fn test_sonderzeichen() {
        let rtf = text_to_rtf("a\\b{c}d");
        assert!(rtf.contains("a\\\\b\\{c\\}d"));
    }

    #[test]
    fn test_umlaute() {
        let rtf = text_to_rtf("Ä Ö Ü");
        // Ä = U+00C4 = 196
        assert!(rtf.contains("\\u196?"));
        assert!(rtf.contains("\\u214?")); // Ö
        assert!(rtf.contains("\\u220?")); // Ü
    }

    #[test]
    fn test_zeilenumbruch() {
        let rtf = text_to_rtf("Zeile1\nZeile2");
        assert!(rtf.contains("Zeile1\\par Zeile2"));
    }

    #[test]
    fn test_rtf_generator_sections() {
        let section = CompiledSection {
            id: "s1".into(),
            title: "Szene Eins".into(),
            formatted_heading: "Kapitel 1: Der Start".into(),
            section_type: SectionType::Chapter,
            content: "Ein Text mit **Fett** und *Kursiv* sowie Umlauten: Über den Wolken.".into(),
            document: Default::default(),
            word_count: 12,
            page_break_before: true,
        };

        let mut options = CompileOptions::default();
        options.metadata.title = "Mein Roman".into();
        options.metadata.author = "Autor".into();

        let mut buf = Vec::new();
        RtfGenerator::generate(&mut buf, &[section], &options).expect("RTF generation failed");
        let result = String::from_utf8(buf).expect("valid utf8/ascii");

        assert!(result.starts_with("{\\rtf1"));
        assert!(result.ends_with('}'));
        assert!(result.contains("Mein Roman"));
        assert!(result.contains("Kapitel 1: Der Start"));
        assert!(result.contains("\\b Fett\\b0 "));
        assert!(result.contains("\\i Kursiv\\i0 "));
        assert!(result.contains("\\u220?")); // Ü in Über
    }
}
