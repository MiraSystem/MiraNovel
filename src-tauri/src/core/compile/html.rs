use super::markup;
use super::models::{CompileOptions, CompiledSection, SectionType};

pub struct HtmlRenderer;

impl HtmlRenderer {
    pub fn render(
        sections: &[CompiledSection],
        options: &CompileOptions,
        max_sections: Option<usize>,
    ) -> String {
        let meta = &options.metadata;
        let mut html = String::new();

        html.push_str("<div class=\"compile-output\">\n");

        // Title page
        html.push_str(
            "<header class=\"title-page mb-12 text-center py-10 border-b border-border/40\">\n",
        );
        html.push_str(&format!(
            "<h1 class=\"text-3xl font-bold tracking-tight mb-2\">{}</h1>\n",
            markup::escape_html(&meta.title)
        ));
        if let Some(sub) = &meta.subtitle {
            html.push_str(&format!(
                "<h2 class=\"text-xl text-muted-foreground mb-4\">{}</h2>\n",
                markup::escape_html(sub)
            ));
        }
        if !meta.author.trim().is_empty() {
            html.push_str(&format!(
                "<p class=\"text-lg font-medium\">von {}</p>\n",
                markup::escape_html(&meta.author)
            ));
        }
        if let Some(year) = &meta.year {
            html.push_str(&format!(
                "<p class=\"text-xs text-muted-foreground mt-4\">© {}</p>\n",
                markup::escape_html(year)
            ));
        }
        html.push_str("</header>\n\n");

        let display_sections = if let Some(limit) = max_sections {
            &sections[..sections.len().min(limit)]
        } else {
            sections
        };

        for section in display_sections {
            let section_class = match section.section_type {
                SectionType::Chapter => "chapter-section mt-10 mb-6",
                SectionType::Scene => "scene-section my-4",
                SectionType::FrontMatter => "front-matter my-6 italic",
                SectionType::BackMatter => "back-matter my-8 text-center",
                SectionType::BookTitle => "book-title my-8",
            };

            html.push_str(&format!("<section class=\"{}\">\n", section_class));

            if section.section_type == SectionType::Chapter {
                html.push_str(&format!(
                    "<h2 class=\"chapter-heading text-2xl font-serif font-bold text-center my-6\">{}</h2>\n",
                    markup::escape_html(&section.formatted_heading)
                ));
            } else if section.section_type == SectionType::Scene && !section.title.is_empty() {
                html.push_str(&format!(
                    "<div class=\"scene-divider text-center my-6 tracking-widest text-muted-foreground\">{}</div>\n",
                    markup::escape_html(&options.scene_separator)
                ));
            }

            // Body: ausschließlich aus der semantischen Repräsentation rendern.
            html.push_str("<div class=\"section-body font-serif leading-relaxed text-base\">\n");
            let document = section.document();
            html.push_str(&markup::render_html_blocks(&document.blocks));
            html.push_str("</div>\n");
            html.push_str("</section>\n\n");
        }

        html.push_str("</div>\n");
        html
    }
}
