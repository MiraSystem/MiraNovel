use super::markup;
use super::models::{CompileOptions, CompiledSection, SectionLayout, SectionType};
use crate::core::models::binder::{BinderNode, NodeType};
use std::collections::HashMap;

/// Titel wie "Kapitel 3" oder "Chapter 3" enthalten bereits ihre Nummer.
fn is_numbered_section_title(title: &str) -> bool {
    let lowered = title.trim().to_lowercase();
    let mut rest = lowered.as_str();
    for prefix in ["kapitel ", "chapter ", "teil "] {
        if let Some(stripped) = rest.strip_prefix(prefix) {
            rest = stripped;
            break;
        }
    }
    if rest.len() == lowered.len() {
        return false;
    }
    rest.chars()
        .next()
        .map(|c| c.is_ascii_digit())
        .unwrap_or(false)
}

pub struct CompilePipeline;

impl CompilePipeline {
    pub fn build_sections(
        nodes: &[BinderNode],
        contents: &HashMap<String, String>,
        options: &CompileOptions,
    ) -> Vec<CompiledSection> {
        let mut sections = Vec::new();
        let mut chapter_counter: usize = 0;

        // Traverse root nodes (parent_id is None)
        Self::traverse_level(
            nodes,
            None,
            contents,
            options,
            0,
            &mut chapter_counter,
            &mut sections,
        );

        sections
    }

    fn traverse_level(
        all_nodes: &[BinderNode],
        parent_id: Option<&str>,
        contents: &HashMap<String, String>,
        options: &CompileOptions,
        depth: usize,
        chapter_counter: &mut usize,
        out: &mut Vec<CompiledSection>,
    ) {
        let mut children: Vec<&BinderNode> = all_nodes
            .iter()
            .filter(|n| n.parent_id.as_deref() == parent_id)
            .collect();
        children.sort_by_key(|n| n.order);

        for node in children {
            if node.node_type == NodeType::Trash {
                continue;
            }

            if options.filter_included_only && !node.include_in_compile {
                continue;
            }

            if options.excluded_node_ids.contains(&node.id) {
                continue;
            }

            let title_lower = node.title.to_lowercase();
            let is_root_container = depth == 0
                && node.node_type == NodeType::Folder
                && (title_lower == "manuskript"
                    || title_lower == "manuscript"
                    || title_lower == "buch"
                    || title_lower == "novel"
                    || title_lower == "entwurf");
            if is_root_container {
                Self::traverse_level(
                    all_nodes,
                    Some(&node.id),
                    contents,
                    options,
                    depth + 1,
                    chapter_counter,
                    out,
                );
                continue;
            }

            // 1. Priorisiere stets das explizit hinterlegte section_type
            let section_type = if let Some(st) = node.section_type.clone() {
                st
            } else {
                // 2. Einheitliche, deterministische Migrationsregel für Altprojekte
                let is_front = title_lower.contains("prolog")
                    || title_lower.contains("vorwort")
                    || title_lower.contains("widmung");

                let is_back = title_lower.contains("epilog")
                    || title_lower.contains("nachwort")
                    || title_lower.contains("danksagung");

                if is_front {
                    SectionType::FrontMatter
                } else if is_back {
                    SectionType::BackMatter
                } else if node.node_type == NodeType::Folder
                    || (depth <= 1 && node.node_type == NodeType::Text)
                {
                    SectionType::Chapter
                } else {
                    SectionType::Scene
                }
            };

            if matches!(section_type, SectionType::Chapter) {
                *chapter_counter += 1;
            }

            let layout = options
                .section_layouts
                .get(&section_type)
                .cloned()
                .unwrap_or_else(|| SectionLayout {
                    section_type: section_type.clone(),
                    prefix_template: match section_type {
                        SectionType::Chapter => "Kapitel {n}: {title}".to_string(),
                        _ => String::new(),
                    },
                    include_title: !matches!(section_type, SectionType::Scene),
                    include_body: true,
                    page_break_before: matches!(
                        section_type,
                        SectionType::Chapter | SectionType::FrontMatter | SectionType::BackMatter
                    ),
                    separator: Some(options.scene_separator.clone()),
                });

            // Titel, die bereits eine Kapitelnummer tragen ("Kapitel 3"), werden nicht
            // nochmals mit dem Prefix versehen -> kein "Kapitel 1: Kapitel 1".
            let title_has_own_number = is_numbered_section_title(&node.title);

            let formatted_heading = if layout.include_title {
                if title_has_own_number {
                    node.title.clone()
                } else if layout.prefix_template.contains("{n}") {
                    layout
                        .prefix_template
                        .replace("{n}", &chapter_counter.to_string())
                        .replace("{title}", &node.title)
                } else if !layout.prefix_template.is_empty() {
                    format!("{}: {}", layout.prefix_template, node.title)
                } else {
                    node.title.clone()
                }
            } else {
                node.title.clone()
            };

            let content_body = contents.get(&node.id).cloned().unwrap_or_default();
            let document = markup::parse_document(&content_body);
            let word_count = document.word_count();

            let should_include = layout.include_body
                && (!content_body.trim().is_empty()
                    || (node.node_type == NodeType::Folder && depth > 0)
                    || matches!(section_type, SectionType::Chapter));

            if should_include {
                out.push(CompiledSection {
                    id: node.id.clone(),
                    section_type: section_type.clone(),
                    title: node.title.clone(),
                    formatted_heading,
                    content: content_body,
                    document,
                    word_count,
                    page_break_before: layout.page_break_before,
                });
            }

            // Recurse to children of this node
            Self::traverse_level(
                all_nodes,
                Some(&node.id),
                contents,
                options,
                depth + 1,
                chapter_counter,
                out,
            );
        }
    }

    pub fn calculate_stats(sections: &[CompiledSection]) -> (usize, usize) {
        let total_words: usize = sections.iter().map(|s| s.word_count).sum();
        let estimated_pages = if total_words == 0 {
            0
        } else {
            total_words.div_ceil(250) // standard German manuscript 250 words/page
        };
        (total_words, estimated_pages)
    }
}
