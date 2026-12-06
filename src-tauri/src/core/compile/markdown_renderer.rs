use super::markup;
use super::models::{CompileOptions, CompiledSection};

pub struct MarkdownRenderer;

impl MarkdownRenderer {
    pub fn render_markdown(sections: &[CompiledSection], options: &CompileOptions) -> String {
        let meta = &options.metadata;
        let mut output = format!("# {}\n\n", markup::escape_markdown_text(&meta.title));
        if let Some(subtitle) = meta
            .subtitle
            .as_deref()
            .filter(|value| !value.trim().is_empty())
        {
            output.push_str(&format!("*{}*\n\n", markup::escape_markdown_text(subtitle)));
        }
        if !meta.author.trim().is_empty() {
            output.push_str(&format!(
                "*von {}*\n\n",
                markup::escape_markdown_text(&meta.author)
            ));
        }
        output.push_str("---\n\n");

        for section in sections {
            output.push_str(&format!(
                "## {}\n\n",
                markup::escape_markdown_text(&section.formatted_heading)
            ));
            let document = section.document();
            output.push_str(&markup::render_markdown_blocks(&document.blocks));
            if !output.ends_with("\n\n") {
                output.push('\n');
            }
        }
        output
    }

    pub fn render_plain(sections: &[CompiledSection], options: &CompileOptions) -> String {
        let meta = &options.metadata;
        let mut output = format!("{}\n", meta.title);
        if let Some(subtitle) = meta
            .subtitle
            .as_deref()
            .filter(|value| !value.trim().is_empty())
        {
            output.push_str(&format!("{subtitle}\n"));
        }
        if !meta.author.trim().is_empty() {
            output.push_str(&format!("von {}\n", meta.author));
        }
        output.push('\n');

        for section in sections {
            output.push_str(&format!("{}\n\n", section.formatted_heading));
            let document = section.document();
            output.push_str(&markup::render_plain_blocks(&document.blocks));
            if !output.ends_with("\n\n") {
                output.push('\n');
            }
        }
        output
    }
}
