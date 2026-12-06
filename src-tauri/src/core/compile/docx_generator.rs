use super::docx_formatter::{p_inlines, p_style, sect_pr, styles_xml};
use super::markup::{Block, Inline};
use super::models::{CompileOptions, CompiledSection, SectionType};
use crate::core::error::{CoreError, CoreResult};
use std::io::{Seek, Write};
use zip::write::SimpleFileOptions;
use zip::{CompressionMethod, ZipWriter};

pub struct DocxGenerator;

impl DocxGenerator {
    pub fn generate<W: Write + Seek>(
        writer: W,
        sections: &[CompiledSection],
        options: &CompileOptions,
    ) -> CoreResult<()> {
        let mut zip = ZipWriter::new(writer);
        let opt = SimpleFileOptions::default().compression_method(CompressionMethod::Deflated);

        // 1. [Content_Types].xml
        zip.start_file("[Content_Types].xml", opt)?;
        zip.write_all(
            b"<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>\n\
            <Types xmlns=\"http://schemas.openxmlformats.org/package/2006/content-types\">\n\
              <Default Extension=\"rels\" ContentType=\"application/vnd.openxmlformats-package.relationships+xml\"/>\n\
              <Default Extension=\"xml\" ContentType=\"application/xml\"/>\n\
              <Override PartName=\"/word/document.xml\" ContentType=\"application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml\"/>\n\
              <Override PartName=\"/word/styles.xml\" ContentType=\"application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml\"/>\n\
            </Types>",
        )?;

        // 2. _rels/.rels
        zip.start_file("_rels/.rels", opt)?;
        zip.write_all(
            b"<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>\n\
            <Relationships xmlns=\"http://schemas.openxmlformats.org/package/2006/relationships\">\n\
              <Relationship Id=\"rId1\" Type=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument\" Target=\"word/document.xml\"/>\n\
            </Relationships>",
        )?;

        // 3. word/_rels/document.xml.rels
        zip.start_file("word/_rels/document.xml.rels", opt)?;
        zip.write_all(
            b"<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>\n\
            <Relationships xmlns=\"http://schemas.openxmlformats.org/package/2006/relationships\">\n\
              <Relationship Id=\"rId1\" Type=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles\" Target=\"styles.xml\"/>\n\
            </Relationships>",
        )?;

        // 4. word/styles.xml
        zip.start_file("word/styles.xml", opt)?;
        zip.write_all(styles_xml(options).as_bytes())?;

        // 5. word/document.xml
        zip.start_file("word/document.xml", opt)?;
        let mut doc_xml = String::with_capacity(65536);
        doc_xml.push_str(
            "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>\n\
            <w:document xmlns:w=\"http://schemas.openxmlformats.org/wordprocessingml/2006/main\">\n\
            <w:body>\n",
        );

        let meta = &options.metadata;
        doc_xml.push_str(&p_style("Title", &meta.title));
        if let Some(sub) = meta
            .subtitle
            .as_deref()
            .filter(|value| !value.trim().is_empty())
        {
            doc_xml.push_str(&p_style("Subtitle", sub));
        }
        if !meta.author.trim().is_empty() {
            doc_xml.push_str(&p_style("Author", &format!("von {}", meta.author)));
        }
        doc_xml.push_str("<w:p><w:r><w:br w:type=\"page\"/></w:r></w:p>\n");

        for section in sections {
            if section.page_break_before && section.section_type != SectionType::Scene {
                doc_xml.push_str("<w:p><w:r><w:br w:type=\"page\"/></w:r></w:p>\n");
            }

            match section.section_type {
                SectionType::Chapter | SectionType::FrontMatter | SectionType::BackMatter => {
                    if !section.formatted_heading.trim().is_empty() {
                        doc_xml.push_str(&p_style("Heading1", &section.formatted_heading));
                    }
                }
                SectionType::Scene => {
                    doc_xml.push_str(&p_style("SceneBreak", &options.scene_separator));
                }
                SectionType::BookTitle => {}
            }

            let document = section.document();
            Self::render_blocks(&document.blocks, options, &mut doc_xml);
        }

        doc_xml.push_str(&sect_pr(options));
        doc_xml.push_str("</w:body></w:document>");

        zip.write_all(doc_xml.as_bytes())?;
        zip.finish()
            .map_err(|e| CoreError::Io(std::io::Error::other(e.to_string())))?;

        Ok(())
    }
    fn render_blocks(blocks: &[Block], options: &CompileOptions, xml: &mut String) {
        for block in blocks {
            match block {
                Block::Paragraph { content } => {
                    xml.push_str(&p_inlines("BodyText", content));
                }
                Block::Heading { level, content } => {
                    let style = match level {
                        1 => "Heading1",
                        2 => "Heading2",
                        _ => "Heading3",
                    };
                    xml.push_str(&p_inlines(style, content));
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
                            "• ".to_string()
                        };
                        Self::render_list_item(item, &prefix, options, xml);
                    }
                }
                Block::Quote { blocks } => {
                    for nested in blocks {
                        if let Block::Paragraph { content } = nested {
                            xml.push_str(&p_inlines("Quote", content));
                        } else {
                            Self::render_blocks(std::slice::from_ref(nested), options, xml);
                        }
                    }
                }
                Block::CodeBlock { text } => {
                    let mut inlines = Vec::new();
                    for (index, line) in text.split('\n').enumerate() {
                        if index > 0 {
                            inlines.push(Inline::LineBreak);
                        }
                        inlines.push(Inline::Code {
                            text: line.to_string(),
                        });
                    }
                    xml.push_str(&p_inlines("Code", &inlines));
                }
                Block::ThematicBreak => {
                    let separator = if options.scene_separator.trim().is_empty() {
                        "* * *"
                    } else {
                        &options.scene_separator
                    };
                    xml.push_str(&p_style("SceneBreak", separator));
                }
            }
        }
    }

    fn render_list_item(item: &[Block], prefix: &str, options: &CompileOptions, xml: &mut String) {
        let mut first = true;
        for block in item {
            match block {
                Block::Paragraph { content } => {
                    let mut combined = Vec::new();
                    if first {
                        combined.push(Inline::Text {
                            text: prefix.to_string(),
                        });
                    }
                    combined.extend(content.iter().cloned());
                    xml.push_str(&p_inlines("ListParagraph", &combined));
                }
                _ => {
                    if first {
                        xml.push_str(&p_inlines(
                            "ListParagraph",
                            &[Inline::Text {
                                text: prefix.to_string(),
                            }],
                        ));
                    }
                    Self::render_blocks(std::slice::from_ref(block), options, xml);
                }
            }
            first = false;
        }
    }
}
