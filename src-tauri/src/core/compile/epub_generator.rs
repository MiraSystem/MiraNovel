use super::markup;
use super::models::{CompileOptions, CompilePreset, CompiledSection, SectionType};
use crate::core::error::{CoreError, CoreResult};
use chrono::Utc;
use std::io::{Seek, Write};
use zip::write::SimpleFileOptions;
use zip::{CompressionMethod, ZipWriter};

pub struct EpubGenerator;

impl EpubGenerator {
    pub fn generate<W: Write + Seek>(
        writer: W,
        sections: &[CompiledSection],
        options: &CompileOptions,
    ) -> CoreResult<()> {
        let mut zip = ZipWriter::new(writer);
        let stored_opt = SimpleFileOptions::default().compression_method(CompressionMethod::Stored);
        let deflated_opt =
            SimpleFileOptions::default().compression_method(CompressionMethod::Deflated);

        // 1. mimetype (muss unkomprimiert und an erster Stelle stehen)
        zip.start_file("mimetype", stored_opt)?;
        zip.write_all(b"application/epub+zip")?;

        // 2. META-INF/container.xml
        zip.start_file("META-INF/container.xml", deflated_opt)?;
        zip.write_all(
            b"<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n\
            <container version=\"1.0\" xmlns=\"urn:oasis:names:tc:opendocument:xmlns:container\">\n\
              <rootfiles>\n\
                <rootfile full-path=\"OEBPS/content.opf\" media-type=\"application/oebps-package+xml\"/>\n\
              </rootfiles>\n\
            </container>",
        )?;

        // 3. OEBPS/style.css
        zip.start_file("OEBPS/style.css", deflated_opt)?;
        zip.write_all(Self::style_css(options).as_bytes())?;

        // 4. Kapitel-Dateien & Manifest/Spine aufbauen
        let mut manifest_items = String::new();
        let mut spine_items = String::new();
        let mut nav_toc_items = String::new();

        let lang = if options.metadata.language.trim().is_empty() {
            "de"
        } else {
            options.metadata.language.trim()
        };

        for (idx, section) in sections.iter().enumerate() {
            let filename = format!("chapter_{:03}.xhtml", idx + 1);
            let item_id = format!("chap_{:03}", idx + 1);

            manifest_items.push_str(&format!(
                "    <item id=\"{}\" href=\"{}\" media-type=\"application/xhtml+xml\"/>\n",
                item_id, filename
            ));
            spine_items.push_str(&format!("    <itemref idref=\"{}\"/>\n", item_id));

            let display_title = if section.section_type == SectionType::Chapter {
                &section.formatted_heading
            } else {
                &section.title
            };

            nav_toc_items.push_str(&format!(
                "      <li><a href=\"{}\">{}</a></li>\n",
                filename,
                Self::escape_xml(display_title)
            ));

            zip.start_file(format!("OEBPS/{}", filename), deflated_opt)?;
            let chapter_html = Self::render_chapter_xhtml(section, options, lang);
            zip.write_all(chapter_html.as_bytes())?;
        }

        // 5. OEBPS/nav.xhtml (EPUB 3 TOC)
        zip.start_file("OEBPS/nav.xhtml", deflated_opt)?;
        let nav_title = format!(
            "Inhaltsverzeichnis – {}",
            Self::escape_xml(&options.metadata.title)
        );
        let nav_doc = format!(
            "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n\
            <!DOCTYPE html>\n\
            <html xmlns=\"http://www.w3.org/1999/xhtml\" xmlns:epub=\"http://www.idpf.org/2007/ops\" xml:lang=\"{0}\" lang=\"{0}\">\n\
            <head>\n\
              <meta charset=\"utf-8\"/>\n\
              <title>{1}</title>\n\
              <link rel=\"stylesheet\" type=\"text/css\" href=\"style.css\"/>\n\
            </head>\n\
            <body>\n\
              <nav epub:type=\"toc\" id=\"toc\" role=\"doc-toc\">\n\
                <h1>Inhaltsverzeichnis</h1>\n\
                <ol>\n{2}\n</ol>\n\
              </nav>\n\
            </body>\n</html>",
            lang, nav_title, nav_toc_items
        );
        zip.write_all(nav_doc.as_bytes())?;

        // 6. OEBPS/content.opf
        zip.start_file("OEBPS/content.opf", deflated_opt)?;
        let meta = &options.metadata;
        let now_iso = Utc::now().format("%Y-%m-%dT%H:%M:%SZ").to_string();

        let unique_id = ulid::Ulid::new().to_string();
        let creator_xml = if meta.author.trim().is_empty() {
            String::new()
        } else {
            format!(
                "    <dc:creator>{}</dc:creator>\n",
                Self::escape_xml(&meta.author)
            )
        };

        let opf_doc = format!(
            "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n\
            <package xmlns=\"http://www.idpf.org/2007/opf\" version=\"3.0\" unique-identifier=\"pub-id\">\n\
              <metadata xmlns:dc=\"http://purl.org/dc/elements/1.1/\">\n\
                <dc:identifier id=\"pub-id\">urn:ulid:{0}</dc:identifier>\n\
                <dc:title>{1}</dc:title>\n\
            {2}\
                <dc:language>{3}</dc:language>\n\
                <meta property=\"dcterms:modified\">{4}</meta>\n\
              </metadata>\n\
              <manifest>\n\
                <item id=\"toc\" href=\"nav.xhtml\" media-type=\"application/xhtml+xml\" properties=\"nav\"/>\n\
                <item id=\"css\" href=\"style.css\" media-type=\"text/css\"/>\n\
            {5}\
              </manifest>\n\
              <spine>\n\
            {6}\
              </spine>\n\
            </package>",
            unique_id,
            Self::escape_xml(&meta.title),
            creator_xml,
            lang,
            now_iso,
            manifest_items,
            spine_items
        );
        zip.write_all(opf_doc.as_bytes())?;

        zip.finish()
            .map_err(|e| CoreError::Io(std::io::Error::other(e.to_string())))?;

        Ok(())
    }

    fn render_chapter_xhtml(
        section: &CompiledSection,
        options: &CompileOptions,
        lang: &str,
    ) -> String {
        let mut body = String::new();

        match section.section_type {
            SectionType::Chapter => {
                body.push_str(&format!(
                    "<h2>{}</h2>\n",
                    Self::escape_xml(&section.formatted_heading)
                ));
            }
            SectionType::Scene => {
                body.push_str(&format!(
                    "<div class=\"separator\">{}</div>\n",
                    Self::escape_xml(&options.scene_separator)
                ));
            }
            _ => {
                body.push_str(&format!("<h2>{}</h2>\n", Self::escape_xml(&section.title)));
            }
        }

        let document = section.document();
        body.push_str(&markup::render_html_blocks(&document.blocks));

        format!(
            "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n\
            <!DOCTYPE html>\n\
            <html xmlns=\"http://www.w3.org/1999/xhtml\" xmlns:epub=\"http://www.idpf.org/2007/ops\" xml:lang=\"{0}\" lang=\"{0}\">\n\
            <head>\n\
              <meta charset=\"utf-8\"/>\n\
              <title>{1}</title>\n\
              <link rel=\"stylesheet\" type=\"text/css\" href=\"style.css\"/>\n\
            </head>\n\
            <body>\n{2}\n</body>\n</html>",
            lang,
            Self::escape_xml(&section.title),
            body
        )
    }

    fn style_css(options: &CompileOptions) -> String {
        const EXTRA: &str = "\nblockquote {\n  margin: 1.2em 2em;\n  font-style: italic;\n}\n\nul, ol {\n  margin: 0.8em 0 0.8em 1.5em;\n  padding: 0;\n}\n\nli {\n  margin-bottom: 0.35em;\n}\n\npre {\n  margin: 1em 0;\n  padding: 0.8em;\n  white-space: pre-wrap;\n  background: #f4f4f4;\n  font-family: monospace;\n  font-size: 0.9em;\n}\n\ncode {\n  font-family: monospace;\n  font-size: 0.92em;\n}\n\nhr {\n  border: 0;\n  text-align: center;\n  margin: 2em 0;\n}\n";
        let css = match options.preset {
            CompilePreset::PaperbackKdp => {
                "body {\n  font-family: \"Garamond\", \"Cormorant Garamond\", Georgia, serif;\n  margin: 6%;\n  line-height: 1.6;\n  text-align: justify;\n}\n\nh1, h2 {\n  text-align: center;\n  margin-top: 2.5em;\n  margin-bottom: 1.2em;\n}\n\np {\n  margin-top: 0;\n  margin-bottom: 0;\n  text-indent: 1.5em;\n}\n\nh1 + p,\nh2 + p,\np:first-of-type,\np.no-indent {\n  text-indent: 0;\n}\n\n.separator {\n  text-align: center;\n  margin: 2em 0;\n  letter-spacing: 0.3em;\n}\n".to_string()
            }
            _ => {
                "body {\n  font-family: \"Georgia\", serif;\n  margin: 5%;\n  line-height: 1.5;\n}\n\nh1, h2 {\n  text-align: center;\n  margin-top: 2.2em;\n  margin-bottom: 1.1em;\n}\n\np {\n  margin-top: 0;\n  margin-bottom: 0.7em;\n  text-indent: 1.5em;\n}\n\nh1 + p,\nh2 + p,\np:first-of-type,\np.no-indent {\n  text-indent: 0;\n}\n\n.separator {\n  text-align: center;\n  margin: 1.8em 0;\n  letter-spacing: 0.25em;\n}\n".to_string()
            }
        };
        format!("{css}{EXTRA}")
    }

    fn escape_xml(s: &str) -> String {
        s.replace('&', "&amp;")
            .replace('<', "&lt;")
            .replace('>', "&gt;")
            .replace('"', "&quot;")
            .replace('\'', "&#39;")
    }
}
