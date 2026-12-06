use super::manifest::RawBinderItem;
use crate::core::compile::models::SectionType;
use crate::core::models::{Binder, BinderNode, NodeType};
use std::collections::HashMap;
use ulid::Ulid;

pub struct BinderBuilder;

impl BinderBuilder {
    pub fn build(raw_items: &[RawBinderItem]) -> (Binder, HashMap<String, String>) {
        let mut id_map: HashMap<String, String> = HashMap::new();
        for item in raw_items {
            id_map.insert(item.scriv_id.clone(), Ulid::new().to_string());
        }

        let mut nodes = Vec::with_capacity(raw_items.len());

        for item in raw_items {
            let ulid = match id_map.get(&item.scriv_id) {
                Some(id) => id.clone(),
                None => Ulid::new().to_string(),
            };

            let parent_ulid = item
                .parent_id
                .as_ref()
                .and_then(|pid| id_map.get(pid))
                .cloned();
            let node_type = Self::determine_node_type(&item.node_type);
            let icon = Self::determine_icon(node_type, &item.title);
            let section_type =
                Self::determine_section_type(node_type, item.section_type.as_deref());

            let mut include = item.include_in_compile;
            if node_type == NodeType::Trash || node_type == NodeType::Research {
                include = false;
            }

            nodes.push(BinderNode {
                id: ulid,
                parent_id: parent_ulid,
                order: (item.order_index as i64 + 1) * 1000,
                node_type,
                title: item.title.clone(),
                icon,
                label_id: item.label.clone(),
                status_id: item.status.clone(),
                include_in_compile: include,
                section_type,
            });
        }

        (Binder::new(nodes), id_map)
    }

    fn determine_node_type(scriv_type: &str) -> NodeType {
        let lower = scriv_type.to_lowercase();
        if lower.contains("trash") {
            NodeType::Trash
        } else if lower.contains("research") {
            NodeType::Research
        } else if lower.contains("folder") {
            NodeType::Folder
        } else {
            NodeType::Text
        }
    }

    fn determine_icon(node_type: NodeType, title: &str) -> Option<String> {
        let lower = title.to_lowercase();
        match node_type {
            NodeType::Trash => Some("trash-2".to_string()),
            NodeType::Research => Some("library".to_string()),
            NodeType::Folder => {
                if lower.contains("draft") || lower.contains("manuskript") {
                    Some("book".to_string())
                } else {
                    Some("folder".to_string())
                }
            }
            NodeType::Text => Some("file-text".to_string()),
            NodeType::Codex => Some("users".to_string()),
        }
    }

    fn determine_section_type(
        node_type: NodeType,
        explicit_type: Option<&str>,
    ) -> Option<SectionType> {
        if let Some(exp) = explicit_type {
            let lower = exp.to_lowercase();
            if lower.contains("chapter") || lower.contains("kapitel") {
                return Some(SectionType::Chapter);
            }
            if lower.contains("scene") || lower.contains("szene") {
                return Some(SectionType::Scene);
            }
        }

        match node_type {
            NodeType::Folder => Some(SectionType::Chapter),
            NodeType::Text => Some(SectionType::Scene),
            _ => None,
        }
    }
}
