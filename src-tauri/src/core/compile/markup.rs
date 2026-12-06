use ego_tree::NodeRef;
use scraper::{Html, Node};
use serde::{Deserialize, Serialize};

/// Semantische Dokumentrepräsentation für alle Exportformate.
///
/// HTML wird genau einmal in diese Struktur überführt. Die einzelnen Generatoren
/// rendern ausschließlich diese Blöcke und parsen keinen HTML- oder Markdown-Text
/// erneut.
#[derive(Debug, Clone, Default, PartialEq, Serialize, Deserialize)]
pub struct RichDocument {
    pub blocks: Vec<Block>,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(tag = "kind", rename_all = "snake_case")]
pub enum Block {
    Paragraph {
        content: Vec<Inline>,
    },
    Heading {
        level: u8,
        content: Vec<Inline>,
    },
    List {
        ordered: bool,
        start: u64,
        items: Vec<Vec<Block>>,
    },
    Quote {
        blocks: Vec<Block>,
    },
    CodeBlock {
        text: String,
    },
    ThematicBreak,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(tag = "kind", rename_all = "snake_case")]
pub enum Inline {
    Text { text: String },
    Bold { content: Vec<Inline> },
    Italic { content: Vec<Inline> },
    Code { text: String },
    Link { href: String, content: Vec<Inline> },
    LineBreak,
}

impl RichDocument {
    pub fn is_empty(&self) -> bool {
        self.blocks.iter().all(Block::is_empty)
    }

    pub fn word_count(&self) -> usize {
        render_plain_blocks(&self.blocks).split_whitespace().count()
    }
}

impl Block {
    pub fn is_empty(&self) -> bool {
        match self {
            Block::Paragraph { content } => inlines_are_empty(content),
            Block::Heading { content, .. } => inlines_are_empty(content),
            Block::List { items, .. } => items.iter().flatten().all(Block::is_empty),
            Block::Quote { blocks } => blocks.iter().all(Block::is_empty),
            Block::CodeBlock { text } => text.trim().is_empty(),
            Block::ThematicBreak => false,
        }
    }
}

/// Parst gespeicherten Dokumentinhalt. TipTap speichert HTML; Altprojekte können
/// weiterhin reinen Text bzw. Markdown enthalten.
pub fn parse_document(content: &str) -> RichDocument {
    if content.trim().is_empty() {
        return RichDocument::default();
    }
    if looks_like_html(content) {
        parse_html(content)
    } else {
        parse_legacy_text(content)
    }
}

fn looks_like_html(content: &str) -> bool {
    const KNOWN_TAGS: &[&str] = &[
        "a",
        "article",
        "b",
        "blockquote",
        "body",
        "br",
        "code",
        "dd",
        "div",
        "dl",
        "dt",
        "em",
        "figcaption",
        "figure",
        "footer",
        "h1",
        "h2",
        "h3",
        "h4",
        "h5",
        "h6",
        "header",
        "hr",
        "html",
        "i",
        "img",
        "li",
        "main",
        "mark",
        "ol",
        "p",
        "pre",
        "s",
        "section",
        "span",
        "strike",
        "strong",
        "sub",
        "sup",
        "table",
        "tbody",
        "td",
        "th",
        "thead",
        "tr",
        "u",
        "ul",
    ];

    let bytes = content.as_bytes();
    let mut i = 0;
    while i < bytes.len() {
        if bytes[i] != b'<' {
            i += 1;
            continue;
        }
        let mut j = i + 1;
        if j < bytes.len() && (bytes[j] == b'!' || bytes[j] == b'?') {
            return true;
        }
        if j < bytes.len() && bytes[j] == b'/' {
            j += 1;
        }
        while j < bytes.len() && bytes[j].is_ascii_whitespace() {
            j += 1;
        }
        let start = j;
        while j < bytes.len() && (bytes[j].is_ascii_alphanumeric() || bytes[j] == b'-') {
            j += 1;
        }
        if start == j {
            i += 1;
            continue;
        }
        let name = content[start..j].to_ascii_lowercase();
        if KNOWN_TAGS.contains(&name.as_str())
            && let Some(end) = content[j..].find('>')
            && !content[j..j + end].contains('\n')
        {
            return true;
        }
        i = j;
    }
    false
}

fn parse_html(content: &str) -> RichDocument {
    let html = Html::parse_fragment(content);
    let mut blocks = Vec::new();
    parse_block_children(html.tree.root(), &mut blocks);
    RichDocument {
        blocks: cleanup_blocks(blocks),
    }
}

fn parse_block_children(parent: NodeRef<'_, Node>, out: &mut Vec<Block>) {
    let mut inline_buffer: Vec<Inline> = Vec::new();

    for child in parent.children() {
        match child.value() {
            Node::Text(text) => inline_buffer.push(Inline::Text {
                text: text.to_string(),
            }),
            Node::Element(element) => {
                let name = element.name().to_ascii_lowercase();
                match name.as_str() {
                    "p" => {
                        flush_paragraph(&mut inline_buffer, out);
                        let content = parse_inline_children(child);
                        out.push(Block::Paragraph { content });
                    }
                    "h1" | "h2" | "h3" | "h4" | "h5" | "h6" => {
                        flush_paragraph(&mut inline_buffer, out);
                        let level = name[1..].parse::<u8>().unwrap_or(1);
                        let content = parse_inline_children(child);
                        out.push(Block::Heading { level, content });
                    }
                    "ul" | "ol" => {
                        flush_paragraph(&mut inline_buffer, out);
                        out.push(parse_list(child, name == "ol"));
                    }
                    "li" => {
                        flush_paragraph(&mut inline_buffer, out);
                        let mut blocks = Vec::new();
                        parse_block_children(child, &mut blocks);
                        out.push(Block::Quote {
                            blocks: cleanup_blocks(blocks),
                        });
                    }
                    "blockquote" => {
                        flush_paragraph(&mut inline_buffer, out);
                        let mut blocks = Vec::new();
                        parse_block_children(child, &mut blocks);
                        out.push(Block::Quote {
                            blocks: cleanup_blocks(blocks),
                        });
                    }
                    "pre" => {
                        flush_paragraph(&mut inline_buffer, out);
                        out.push(Block::CodeBlock {
                            text: text_content_stripped(child),
                        });
                    }
                    "hr" => {
                        flush_paragraph(&mut inline_buffer, out);
                        out.push(Block::ThematicBreak);
                    }
                    "script" | "style" | "template" | "head" => {}
                    "div" | "section" | "article" | "main" | "header" | "footer" | "figure"
                    | "figcaption" | "body" | "html" => {
                        flush_paragraph(&mut inline_buffer, out);
                        let mut nested = Vec::new();
                        parse_block_children(child, &mut nested);
                        if nested.is_empty() {
                            out.push(Block::Paragraph {
                                content: parse_inline_children(child),
                            });
                        } else {
                            out.extend(nested);
                        }
                    }
                    "table" | "thead" | "tbody" | "tr" | "dl" => {
                        flush_paragraph(&mut inline_buffer, out);
                        let mut nested = Vec::new();
                        parse_block_children(child, &mut nested);
                        if nested.is_empty() {
                            out.push(Block::Paragraph {
                                content: parse_inline_children(child),
                            });
                        } else {
                            out.extend(nested);
                        }
                    }
                    "td" | "th" | "dd" | "dt" => {
                        flush_paragraph(&mut inline_buffer, out);
                        let content = parse_inline_children(child);
                        if !inlines_are_empty(&content) {
                            out.push(Block::Paragraph { content });
                        }
                    }
                    _ => collect_inlines(child, &mut inline_buffer),
                }
            }
            _ => {}
        }
    }

    flush_paragraph(&mut inline_buffer, out);
}

fn flush_paragraph(inline_buffer: &mut Vec<Inline>, out: &mut Vec<Block>) {
    let content = finalize_inlines(std::mem::take(inline_buffer));
    if !inlines_are_empty(&content) {
        out.push(Block::Paragraph { content });
    }
}

fn parse_list(element: NodeRef<'_, Node>, ordered: bool) -> Block {
    let start = element
        .value()
        .as_element()
        .and_then(|e| e.attr("start"))
        .and_then(|s| s.trim().parse::<u64>().ok())
        .unwrap_or(1);

    let mut items = Vec::new();
    for child in element.children() {
        if let Node::Element(el) = child.value()
            && el.name().eq_ignore_ascii_case("li")
        {
            let mut blocks = Vec::new();
            parse_block_children(child, &mut blocks);
            let blocks = cleanup_blocks(blocks);
            if !blocks.iter().all(Block::is_empty) {
                items.push(blocks);
            }
        }
    }

    Block::List {
        ordered,
        start,
        items,
    }
}

fn parse_inline_children(parent: NodeRef<'_, Node>) -> Vec<Inline> {
    let mut inlines = Vec::new();
    for child in parent.children() {
        collect_inlines(child, &mut inlines);
    }
    finalize_inlines(inlines)
}

fn collect_inlines(node: NodeRef<'_, Node>, out: &mut Vec<Inline>) {
    match node.value() {
        Node::Text(text) => out.push(Inline::Text {
            text: text.to_string(),
        }),
        Node::Element(element) => {
            let name = element.name().to_ascii_lowercase();
            match name.as_str() {
                "br" => out.push(Inline::LineBreak),
                "strong" | "b" => out.push(Inline::Bold {
                    content: parse_inline_children(node),
                }),
                "em" | "i" => out.push(Inline::Italic {
                    content: parse_inline_children(node),
                }),
                "code" => out.push(Inline::Code {
                    text: text_content(node),
                }),
                "a" => {
                    let content = parse_inline_children(node);
                    let href = element
                        .attr("href")
                        .map(str::trim)
                        .filter(|value| !value.is_empty());
                    if let Some(href) = href {
                        out.push(Inline::Link {
                            href: href.to_string(),
                            content,
                        });
                    } else {
                        out.extend(content);
                    }
                }
                "img" => {
                    if let Some(alt) = element.attr("alt").filter(|alt| !alt.trim().is_empty()) {
                        out.push(Inline::Text {
                            text: alt.to_string(),
                        });
                    }
                }
                "script" | "style" | "template" | "head" => {}
                _ => {
                    for child in node.children() {
                        collect_inlines(child, out);
                    }
                }
            }
        }
        _ => {}
    }
}

fn text_content(node: NodeRef<'_, Node>) -> String {
    let mut out = String::new();
    collect_text(node, &mut out);
    out
}

fn text_content_stripped(node: NodeRef<'_, Node>) -> String {
    let mut text = text_content(node);
    if let Some(stripped) = text.strip_prefix('\n') {
        text = stripped.to_string();
    }
    if let Some(stripped) = text.strip_suffix('\n') {
        text = stripped.to_string();
    }
    text
}

fn collect_text(node: NodeRef<'_, Node>, out: &mut String) {
    for child in node.children() {
        match child.value() {
            Node::Text(text) => out.push_str(text),
            Node::Element(element) if element.name().eq_ignore_ascii_case("br") => {
                out.push('\n');
            }
            Node::Element(element)
                if matches!(
                    element.name().to_ascii_lowercase().as_str(),
                    "script" | "style" | "template"
                ) => {}
            _ => collect_text(child, out),
        }
    }
}

fn finalize_inlines(inlines: Vec<Inline>) -> Vec<Inline> {
    let mut merged: Vec<Inline> = Vec::new();
    for inline in inlines {
        match inline {
            Inline::Text { text } => {
                let text = collapse_html_whitespace(&text);
                if text.is_empty() {
                    continue;
                }
                if let Some(Inline::Text { text: previous }) = merged.last_mut() {
                    previous.push_str(&text);
                } else {
                    merged.push(Inline::Text { text });
                }
            }
            Inline::Bold { content } => {
                let content = finalize_inlines(content);
                if !inlines_are_empty(&content) {
                    merged.push(Inline::Bold { content });
                }
            }
            Inline::Italic { content } => {
                let content = finalize_inlines(content);
                if !inlines_are_empty(&content) {
                    merged.push(Inline::Italic { content });
                }
            }
            Inline::Link { href, content } => {
                let content = finalize_inlines(content);
                if !inlines_are_empty(&content) {
                    merged.push(Inline::Link { href, content });
                }
            }
            Inline::Code { text } => {
                if !text.is_empty() {
                    merged.push(Inline::Code { text });
                }
            }
            Inline::LineBreak => merged.push(Inline::LineBreak),
        }
    }
    trim_inline_edges(&mut merged);
    merged
}

fn collapse_html_whitespace(text: &str) -> String {
    let mut out = String::with_capacity(text.len());
    let mut previous_was_space = false;
    for ch in text.chars() {
        if ch.is_whitespace() {
            if !previous_was_space {
                out.push(' ');
                previous_was_space = true;
            }
        } else {
            out.push(ch);
            previous_was_space = false;
        }
    }
    out
}

fn trim_inline_edges(inlines: &mut Vec<Inline>) {
    loop {
        let remove = match inlines.first_mut() {
            Some(Inline::Text { text }) => {
                let trimmed = text.trim_start();
                if trimmed.is_empty() {
                    true
                } else {
                    *text = trimmed.to_string();
                    break;
                }
            }
            Some(Inline::Bold { content }) | Some(Inline::Italic { content }) => {
                trim_inline_edges(content);
                if inlines_are_empty(content) {
                    true
                } else {
                    break;
                }
            }
            Some(Inline::Link { content, .. }) => {
                trim_inline_edges(content);
                if inlines_are_empty(content) {
                    true
                } else {
                    break;
                }
            }
            Some(Inline::LineBreak) => true,
            Some(Inline::Code { .. }) | None => break,
        };
        if remove {
            inlines.remove(0);
        }
    }

    loop {
        let remove = match inlines.last_mut() {
            Some(Inline::Text { text }) => {
                let trimmed = text.trim_end();
                if trimmed.is_empty() {
                    true
                } else {
                    *text = trimmed.to_string();
                    break;
                }
            }
            Some(Inline::Bold { content }) | Some(Inline::Italic { content }) => {
                trim_inline_edges(content);
                if inlines_are_empty(content) {
                    true
                } else {
                    break;
                }
            }
            Some(Inline::Link { content, .. }) => {
                trim_inline_edges(content);
                if inlines_are_empty(content) {
                    true
                } else {
                    break;
                }
            }
            Some(Inline::LineBreak) => true,
            Some(Inline::Code { .. }) | None => break,
        };
        if remove {
            inlines.pop();
        }
    }
}

fn inlines_are_empty(inlines: &[Inline]) -> bool {
    inlines.iter().all(|inline| match inline {
        Inline::Text { text } => text.trim().is_empty(),
        Inline::Bold { content } | Inline::Italic { content } => inlines_are_empty(content),
        Inline::Link { content, .. } => inlines_are_empty(content),
        Inline::Code { text } => text.is_empty(),
        Inline::LineBreak => true,
    })
}

fn cleanup_blocks(blocks: Vec<Block>) -> Vec<Block> {
    let mut cleaned = Vec::new();
    for block in blocks {
        match block {
            Block::Paragraph { content } => {
                if inlines_are_empty(&content) {
                    continue;
                }
                if is_scene_break(&content) {
                    cleaned.push(Block::ThematicBreak);
                } else {
                    cleaned.push(Block::Paragraph { content });
                }
            }
            Block::Heading { level, content } => {
                if !inlines_are_empty(&content) {
                    cleaned.push(Block::Heading {
                        level: level.clamp(1, 6),
                        content,
                    });
                }
            }
            Block::List {
                ordered,
                start,
                items,
            } => {
                let items: Vec<Vec<Block>> = items
                    .into_iter()
                    .map(cleanup_blocks)
                    .filter(|item| !item.is_empty())
                    .collect();
                if !items.is_empty() {
                    cleaned.push(Block::List {
                        ordered,
                        start,
                        items,
                    });
                }
            }
            Block::Quote { blocks } => {
                let nested = cleanup_blocks(blocks);
                if !nested.is_empty() {
                    cleaned.push(Block::Quote { blocks: nested });
                }
            }
            Block::CodeBlock { text } => {
                if !text.trim().is_empty() {
                    cleaned.push(Block::CodeBlock { text });
                }
            }
            Block::ThematicBreak => cleaned.push(Block::ThematicBreak),
        }
    }
    cleaned
}

fn is_scene_break(content: &[Inline]) -> bool {
    if content.len() != 1 {
        return false;
    }
    match &content[0] {
        Inline::Text { text } => {
            let trimmed = text.trim();
            matches!(trimmed, "* * *" | "***" | "---" | "___")
        }
        _ => false,
    }
}

fn parse_legacy_text(content: &str) -> RichDocument {
    let normalized = content.replace("\r\n", "\n").replace('\r', "\n");
    let lines: Vec<&str> = normalized.split('\n').collect();
    let mut blocks = Vec::new();
    let mut paragraph: Vec<Inline> = Vec::new();
    let mut list: Option<(bool, u64, Vec<Vec<Block>>)> = None;
    let mut quote: Vec<Block> = Vec::new();
    let mut quote_paragraph: Vec<Inline> = Vec::new();
    let mut index = 0;

    while index < lines.len() {
        let line = lines[index];
        let trimmed = line.trim();

        if let Some(fence) = trimmed.strip_prefix("```") {
            flush_legacy_paragraph(&mut paragraph, &mut blocks);
            flush_legacy_list(&mut list, &mut blocks);
            flush_legacy_quote(&mut quote_paragraph, &mut quote, &mut blocks);
            let marker = format!("```{}", fence.trim());
            let mut code_lines = Vec::new();
            index += 1;
            while index < lines.len() && lines[index].trim() != marker {
                code_lines.push(lines[index]);
                index += 1;
            }
            blocks.push(Block::CodeBlock {
                text: code_lines.join("\n"),
            });
            index += 1;
            continue;
        }

        if trimmed.is_empty() {
            flush_legacy_paragraph(&mut paragraph, &mut blocks);
            flush_legacy_list(&mut list, &mut blocks);
            flush_legacy_quote(&mut quote_paragraph, &mut quote, &mut blocks);
            index += 1;
            continue;
        }

        if let Some((level, heading)) = legacy_heading(trimmed) {
            flush_legacy_paragraph(&mut paragraph, &mut blocks);
            flush_legacy_list(&mut list, &mut blocks);
            flush_legacy_quote(&mut quote_paragraph, &mut quote, &mut blocks);
            blocks.push(Block::Heading {
                level,
                content: parse_legacy_inlines(heading),
            });
            index += 1;
            continue;
        }

        if matches!(trimmed, "* * *" | "***" | "---" | "___") {
            flush_legacy_paragraph(&mut paragraph, &mut blocks);
            flush_legacy_list(&mut list, &mut blocks);
            flush_legacy_quote(&mut quote_paragraph, &mut quote, &mut blocks);
            blocks.push(Block::ThematicBreak);
            index += 1;
            continue;
        }

        if let Some(item) = trimmed
            .strip_prefix("> ")
            .or_else(|| trimmed.strip_prefix('>'))
        {
            flush_legacy_paragraph(&mut paragraph, &mut blocks);
            flush_legacy_list(&mut list, &mut blocks);
            if !quote_paragraph.is_empty() {
                let content = finalize_inlines(std::mem::take(&mut quote_paragraph));
                if !inlines_are_empty(&content) {
                    quote.push(Block::Paragraph { content });
                }
            }
            quote_paragraph = parse_legacy_inlines(item.trim());
            index += 1;
            continue;
        }

        if let Some((ordered, number, item)) = legacy_list_item(trimmed) {
            flush_legacy_paragraph(&mut paragraph, &mut blocks);
            flush_legacy_quote(&mut quote_paragraph, &mut quote, &mut blocks);
            let replace = match &list {
                Some((current_ordered, _, _)) => *current_ordered != ordered,
                None => true,
            };
            if replace {
                flush_legacy_list(&mut list, &mut blocks);
                list = Some((ordered, number, Vec::new()));
            }
            let item_blocks = vec![Block::Paragraph {
                content: parse_legacy_inlines(item),
            }];
            if let Some((_, _, items)) = &mut list {
                items.push(item_blocks);
            }
            index += 1;
            continue;
        }

        flush_legacy_list(&mut list, &mut blocks);
        if !paragraph.is_empty() {
            paragraph.push(Inline::LineBreak);
        }
        paragraph.extend(parse_legacy_inlines(trimmed));
        index += 1;
    }

    flush_legacy_paragraph(&mut paragraph, &mut blocks);
    flush_legacy_list(&mut list, &mut blocks);
    flush_legacy_quote(&mut quote_paragraph, &mut quote, &mut blocks);

    RichDocument {
        blocks: cleanup_blocks(blocks),
    }
}

fn legacy_heading(line: &str) -> Option<(u8, &str)> {
    let hashes = line.bytes().take_while(|byte| *byte == b'#').count();
    if hashes == 0 || hashes > 6 {
        return None;
    }
    let rest = line.get(hashes..)?;
    let heading = rest.strip_prefix(' ')?;
    Some((hashes as u8, heading.trim()))
}

fn legacy_list_item(line: &str) -> Option<(bool, u64, &str)> {
    for prefix in ["- ", "* ", "+ "] {
        if let Some(item) = line.strip_prefix(prefix) {
            return Some((false, 1, item.trim()));
        }
    }

    let digits = line.bytes().take_while(u8::is_ascii_digit).count();
    if digits > 0 {
        let rest = &line[digits..];
        if let Some(item) = rest.strip_prefix(". ") {
            let number = line[..digits].parse::<u64>().unwrap_or(1);
            return Some((true, number, item.trim()));
        }
    }
    None
}

fn parse_legacy_inlines(text: &str) -> Vec<Inline> {
    let mut inlines = Vec::new();
    let mut current = String::new();
    let chars: Vec<char> = text.chars().collect();
    let mut index = 0;

    while index < chars.len() {
        let ch = chars[index];
        if ch == '*' && chars.get(index + 1) == Some(&'*') {
            push_text(&mut current, &mut inlines);
            index += 2;
            let mut content = Vec::new();
            let mut inner = String::new();
            while index < chars.len() {
                if chars[index] == '*' && chars.get(index + 1) == Some(&'*') {
                    index += 2;
                    break;
                }
                inner.push(chars[index]);
                index += 1;
            }
            content.push(Inline::Text { text: inner });
            inlines.push(Inline::Bold {
                content: finalize_inlines(content),
            });
            continue;
        }
        if ch == '*' {
            push_text(&mut current, &mut inlines);
            index += 1;
            let mut inner = String::new();
            while index < chars.len() {
                if chars[index] == '*' {
                    index += 1;
                    break;
                }
                inner.push(chars[index]);
                index += 1;
            }
            let content = finalize_inlines(vec![Inline::Text { text: inner }]);
            if !inlines_are_empty(&content) {
                inlines.push(Inline::Italic { content });
            }
            continue;
        }
        if ch == '`' {
            push_text(&mut current, &mut inlines);
            index += 1;
            let mut code = String::new();
            while index < chars.len() {
                if chars[index] == '`' {
                    index += 1;
                    break;
                }
                code.push(chars[index]);
                index += 1;
            }
            inlines.push(Inline::Code { text: code });
            continue;
        }
        current.push(ch);
        index += 1;
    }

    push_text(&mut current, &mut inlines);
    finalize_inlines(inlines)
}

fn push_text(current: &mut String, inlines: &mut Vec<Inline>) {
    if !current.is_empty() {
        inlines.push(Inline::Text {
            text: std::mem::take(current),
        });
    }
}

fn flush_legacy_paragraph(paragraph: &mut Vec<Inline>, blocks: &mut Vec<Block>) {
    let content = finalize_inlines(std::mem::take(paragraph));
    if !inlines_are_empty(&content) {
        blocks.push(Block::Paragraph { content });
    }
}

fn flush_legacy_list(list: &mut Option<(bool, u64, Vec<Vec<Block>>)>, blocks: &mut Vec<Block>) {
    if let Some((ordered, start, items)) = list.take() {
        let items: Vec<Vec<Block>> = items
            .into_iter()
            .map(cleanup_blocks)
            .filter(|item| !item.is_empty())
            .collect();
        if !items.is_empty() {
            blocks.push(Block::List {
                ordered,
                start,
                items,
            });
        }
    }
}

fn flush_legacy_quote(
    paragraph: &mut Vec<Inline>,
    quote: &mut Vec<Block>,
    blocks: &mut Vec<Block>,
) {
    let content = finalize_inlines(std::mem::take(paragraph));
    if !inlines_are_empty(&content) {
        quote.push(Block::Paragraph { content });
    }
    if !quote.is_empty() {
        blocks.push(Block::Quote {
            blocks: cleanup_blocks(std::mem::take(quote)),
        });
    }
}

pub fn render_html_blocks(blocks: &[Block]) -> String {
    let mut html = String::new();
    for block in blocks {
        render_html_block(block, &mut html);
    }
    html
}

fn render_html_block(block: &Block, html: &mut String) {
    match block {
        Block::Paragraph { content } => {
            html.push_str("<p>");
            render_html_inlines(content, html);
            html.push_str("</p>\n");
        }
        Block::Heading { level, content } => {
            let level = (*level).clamp(1, 6);
            html.push_str(&format!("<h{level}>"));
            render_html_inlines(content, html);
            html.push_str(&format!("</h{level}>\n"));
        }
        Block::List {
            ordered,
            start,
            items,
        } => {
            if *ordered {
                if *start > 1 {
                    html.push_str(&format!("<ol start=\"{}\">\n", start));
                } else {
                    html.push_str("<ol>\n");
                }
            } else {
                html.push_str("<ul>\n");
            }
            for item in items {
                html.push_str("<li>");
                if item.len() == 1 {
                    if let Block::Paragraph { content } = &item[0] {
                        render_html_inlines(content, html);
                    } else {
                        html.push('\n');
                        render_html_block(&item[0], html);
                    }
                } else {
                    html.push('\n');
                    for nested in item {
                        render_html_block(nested, html);
                    }
                }
                html.push_str("</li>\n");
            }
            html.push_str(if *ordered { "</ol>\n" } else { "</ul>\n" });
        }
        Block::Quote { blocks } => {
            html.push_str("<blockquote>\n");
            render_html_blocks_into(blocks, html);
            html.push_str("</blockquote>\n");
        }
        Block::CodeBlock { text } => {
            html.push_str("<pre><code>");
            html.push_str(&escape_html(text));
            html.push_str("</code></pre>\n");
        }
        Block::ThematicBreak => html.push_str("<hr/>\n"),
    }
}

fn render_html_blocks_into(blocks: &[Block], html: &mut String) {
    for block in blocks {
        render_html_block(block, html);
    }
}

pub fn render_html_inlines(inlines: &[Inline], html: &mut String) {
    for inline in inlines {
        match inline {
            Inline::Text { text } => html.push_str(&escape_html(text)),
            Inline::Bold { content } => {
                html.push_str("<strong>");
                render_html_inlines(content, html);
                html.push_str("</strong>");
            }
            Inline::Italic { content } => {
                html.push_str("<em>");
                render_html_inlines(content, html);
                html.push_str("</em>");
            }
            Inline::Code { text } => {
                html.push_str("<code>");
                html.push_str(&escape_html(text));
                html.push_str("</code>");
            }
            Inline::Link { href, content } => {
                html.push_str("<a href=\"");
                html.push_str(&escape_html(href));
                html.push_str("\">");
                render_html_inlines(content, html);
                html.push_str("</a>");
            }
            Inline::LineBreak => html.push_str("<br/>"),
        }
    }
}

pub fn render_markdown_blocks(blocks: &[Block]) -> String {
    let mut markdown = String::new();
    for block in blocks {
        render_markdown_block(block, &mut markdown, 0);
    }
    markdown
}

fn render_markdown_block(block: &Block, markdown: &mut String, depth: usize) {
    match block {
        Block::Paragraph { content } => {
            render_markdown_inlines(content, markdown);
            markdown.push_str("\n\n");
        }
        Block::Heading { level, content } => {
            markdown.push_str(&"#".repeat((*level).clamp(1, 6) as usize));
            markdown.push(' ');
            render_markdown_inlines(content, markdown);
            markdown.push_str("\n\n");
        }
        Block::List {
            ordered,
            start,
            items,
        } => {
            for (index, item) in items.iter().enumerate() {
                let indent = "  ".repeat(depth);
                markdown.push_str(&indent);
                if *ordered {
                    markdown.push_str(&format!("{}. ", start + index as u64));
                } else {
                    markdown.push_str("- ");
                }
                render_markdown_item(item, markdown, depth);
            }
            markdown.push('\n');
        }
        Block::Quote { blocks } => {
            let mut inner = String::new();
            for nested in blocks {
                render_markdown_block(nested, &mut inner, 0);
            }
            for line in inner.trim_end().lines() {
                markdown.push_str("> ");
                markdown.push_str(line);
                markdown.push('\n');
            }
            markdown.push('\n');
        }
        Block::CodeBlock { text } => {
            let fence = markdown_fence(text);
            markdown.push_str(&fence);
            markdown.push_str("text\n");
            markdown.push_str(text);
            markdown.push('\n');
            markdown.push_str(&fence);
            markdown.push_str("\n\n");
        }
        Block::ThematicBreak => markdown.push_str("---\n\n"),
    }
}

fn render_markdown_item(item: &[Block], markdown: &mut String, depth: usize) {
    let mut first = true;
    for block in item {
        match block {
            Block::Paragraph { content } => {
                if !first {
                    markdown.push_str(&"  ".repeat(depth + 1));
                }
                render_markdown_inlines(content, markdown);
                markdown.push('\n');
            }
            _ => {
                if !first {
                    markdown.push_str(&"  ".repeat(depth + 1));
                }
                let mut nested = String::new();
                render_markdown_block(block, &mut nested, depth + 1);
                let prefix = "  ".repeat(depth + 1);
                markdown.push_str(nested.trim_start_matches(prefix.as_str()));
            }
        }
        first = false;
    }
}

fn markdown_fence(text: &str) -> String {
    let mut longest = 0;
    for run in text.split(|ch| ch != '`') {
        longest = longest.max(run.len());
    }
    "`".repeat((longest + 1).max(3))
}

pub fn render_markdown_inlines(inlines: &[Inline], markdown: &mut String) {
    for inline in inlines {
        match inline {
            Inline::Text { text } => markdown.push_str(&escape_markdown_text(text)),
            Inline::Bold { content } => {
                markdown.push_str("**");
                render_markdown_inlines(content, markdown);
                markdown.push_str("**");
            }
            Inline::Italic { content } => {
                markdown.push('*');
                render_markdown_inlines(content, markdown);
                markdown.push('*');
            }
            Inline::Code { text } => {
                if text.contains('`') {
                    markdown.push_str("`` ");
                    markdown.push_str(text);
                    markdown.push_str(" ``");
                } else {
                    markdown.push('`');
                    markdown.push_str(text);
                    markdown.push('`');
                }
            }
            Inline::Link { href, content } => {
                markdown.push('[');
                render_markdown_inlines(content, markdown);
                markdown.push_str("](");
                markdown.push_str(&escape_markdown_url(href));
                markdown.push(')');
            }
            Inline::LineBreak => markdown.push_str("  \n"),
        }
    }
}

pub fn render_plain_blocks(blocks: &[Block]) -> String {
    let mut text = String::new();
    for block in blocks {
        render_plain_block(block, &mut text, 0);
    }
    text
}

fn render_plain_block(block: &Block, text: &mut String, depth: usize) {
    match block {
        Block::Paragraph { content } => {
            render_plain_inlines(content, text);
            text.push_str("\n\n");
        }
        Block::Heading { content, .. } => {
            render_plain_inlines(content, text);
            text.push_str("\n\n");
        }
        Block::List {
            ordered,
            start,
            items,
        } => {
            for (index, item) in items.iter().enumerate() {
                text.push_str(&"  ".repeat(depth));
                if *ordered {
                    text.push_str(&format!("{}. ", start + index as u64));
                } else {
                    text.push_str("- ");
                }
                render_plain_item(item, text, depth);
            }
            text.push('\n');
        }
        Block::Quote { blocks } => {
            let mut inner = String::new();
            for nested in blocks {
                render_plain_block(nested, &mut inner, 0);
            }
            for line in inner.trim_end().lines() {
                text.push_str("> ");
                text.push_str(line);
                text.push('\n');
            }
            text.push('\n');
        }
        Block::CodeBlock { text: code } => {
            text.push_str(code);
            text.push_str("\n\n");
        }
        Block::ThematicBreak => text.push_str("* * *\n\n"),
    }
}

fn render_plain_item(item: &[Block], text: &mut String, depth: usize) {
    let mut first = true;
    for block in item {
        match block {
            Block::Paragraph { content } => {
                if !first {
                    text.push_str(&"  ".repeat(depth + 1));
                }
                render_plain_inlines(content, text);
                text.push('\n');
            }
            _ => {
                let mut nested = String::new();
                render_plain_block(block, &mut nested, depth + 1);
                let prefix = "  ".repeat(depth + 1);
                text.push_str(nested.trim_start_matches(prefix.as_str()));
            }
        }
        first = false;
    }
}

pub fn render_plain_inlines(inlines: &[Inline], text: &mut String) {
    for inline in inlines {
        match inline {
            Inline::Text { text: value } => text.push_str(value),
            Inline::Bold { content } | Inline::Italic { content } => {
                render_plain_inlines(content, text);
            }
            Inline::Code { text: value } => text.push_str(value),
            Inline::Link { href, content } => {
                render_plain_inlines(content, text);
                if !href.is_empty() {
                    text.push_str(" (");
                    text.push_str(href);
                    text.push(')');
                }
            }
            Inline::LineBreak => text.push('\n'),
        }
    }
}

pub fn escape_html(text: &str) -> String {
    text.replace('&', "&amp;")
        .replace('<', "&lt;")
        .replace('>', "&gt;")
        .replace('"', "&quot;")
        .replace('\'', "&#39;")
}

pub fn escape_markdown_text(text: &str) -> String {
    let mut escaped = String::with_capacity(text.len());
    for ch in text.chars() {
        if matches!(
            ch,
            '\\' | '*' | '_' | '[' | ']' | '#' | '`' | '<' | '>' | '|' | '~'
        ) {
            escaped.push('\\');
        }
        escaped.push(ch);
    }
    escaped
}

fn escape_markdown_url(url: &str) -> String {
    url.replace('\\', "\\\\")
        .replace('(', "\\(")
        .replace(')', "\\)")
        .replace(' ', "%20")
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_paragraphs_and_inline_formatting() {
        let document = parse_document(
            "<p>Ein <strong>fetter</strong> und <em>kursiver</em> Satz<br/>neue Zeile.</p>",
        );

        assert_eq!(document.blocks.len(), 1);
        let Block::Paragraph { content } = &document.blocks[0] else {
            panic!("expected paragraph");
        };
        assert!(matches!(content[1], Inline::Bold { .. }));
        assert!(matches!(content[3], Inline::Italic { .. }));
        assert!(
            content
                .iter()
                .any(|inline| matches!(inline, Inline::LineBreak))
        );

        let html = render_html_blocks(&document.blocks);
        assert!(html.contains("<strong>fetter</strong>"));
        assert!(html.contains("<em>kursiver</em>"));
        assert!(html.contains("<br/>"));
        assert!(!html.contains("&lt;strong"));
    }

    #[test]
    fn parses_headings_lists_and_quotes() {
        let document = parse_document(
            "<h2>Kapitel</h2><ul><li>Erster Punkt</li><li>Zweiter Punkt</li></ul>\
             <ol start=\"3\"><li>Dritter</li></ol><blockquote><p>Zitat</p></blockquote>",
        );

        assert!(matches!(
            document.blocks[0],
            Block::Heading { level: 2, .. }
        ));
        assert!(matches!(
            document.blocks[1],
            Block::List { ordered: false, .. }
        ));
        assert!(matches!(
            document.blocks[2],
            Block::List {
                ordered: true,
                start: 3,
                ..
            }
        ));
        assert!(matches!(document.blocks[3], Block::Quote { .. }));

        let markdown = render_markdown_blocks(&document.blocks);
        assert!(markdown.contains("## Kapitel"));
        assert!(markdown.contains("- Erster Punkt"));
        assert!(markdown.contains("3. Dritter"));
        assert!(markdown.contains("> Zitat"));
    }

    #[test]
    fn preserves_literal_html_in_code_blocks() {
        let document = parse_document(
            "<pre><code>&lt;h1&gt;Kein Titel&lt;/h1&gt;\n&lt;p&gt;Text&lt;/p&gt;</code></pre>",
        );

        assert_eq!(document.blocks.len(), 1);
        let Block::CodeBlock { text } = &document.blocks[0] else {
            panic!("expected code block");
        };
        assert_eq!(text, "<h1>Kein Titel</h1>\n<p>Text</p>");

        let html = render_html_blocks(&document.blocks);
        assert!(html.contains("&lt;h1&gt;Kein Titel&lt;/h1&gt;"));
        assert!(!html.contains("<h1>Kein Titel</h1>"));

        let markdown = render_markdown_blocks(&document.blocks);
        assert!(markdown.contains("```text\n<h1>Kein Titel</h1>"));
    }

    #[test]
    fn decodes_entities_exactly_once() {
        let document = parse_document("<p>Tom &amp; Jerry &lt;3 &quot;Zitat&quot;</p>");
        let html = render_html_blocks(&document.blocks);
        assert!(html.contains("Tom &amp; Jerry &lt;3 &quot;Zitat&quot;"));
        assert!(!html.contains("&amp;amp;"));
    }

    #[test]
    fn parses_legacy_markdown_and_plain_text() {
        let document = parse_document(
            "# Überschrift\n\nEin **fetter** und *kursiver* Satz mit `Code`.\n\n\
             - Punkt eins\n- Punkt zwei\n\n> Zitat\n",
        );

        assert!(matches!(
            document.blocks[0],
            Block::Heading { level: 1, .. }
        ));
        assert!(matches!(document.blocks[1], Block::Paragraph { .. }));
        assert!(matches!(
            document.blocks[2],
            Block::List { ordered: false, .. }
        ));
        assert!(matches!(document.blocks[3], Block::Quote { .. }));

        let markdown = render_markdown_blocks(&document.blocks);
        assert!(markdown.contains("**fetter**"));
        assert!(markdown.contains("*kursiver*"));
        assert!(markdown.contains("`Code`"));
    }

    #[test]
    fn word_count_ignores_markup() {
        let document = parse_document("<h1>Titel</h1><p>Ein <strong>fetter</strong> Satz.</p>");
        assert_eq!(document.word_count(), 4);
    }
}
