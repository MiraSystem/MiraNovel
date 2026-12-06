use crate::core::compile::models::SectionType;
use serde::{Deserialize, Serialize};
use std::collections::HashSet;
use ulid::Ulid;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum NodeType {
    Folder,
    Text,
    Research,
    Codex,
    Trash,
}

impl NodeType {
    pub fn is_container(self) -> bool {
        matches!(
            self,
            Self::Folder | Self::Research | Self::Codex | Self::Trash
        )
    }
}

fn default_true() -> bool {
    true
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct BinderNode {
    pub id: String,
    pub parent_id: Option<String>,
    pub order: i64,

    #[serde(rename = "type")]
    pub node_type: NodeType,

    pub title: String,

    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub icon: Option<String>,

    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub label_id: Option<String>,

    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub status_id: Option<String>,

    #[serde(default = "default_true")]
    pub include_in_compile: bool,

    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub section_type: Option<SectionType>,
}

impl BinderNode {
    fn base(
        title: impl Into<String>,
        parent_id: Option<String>,
        order: i64,
        node_type: NodeType,
        icon: Option<String>,
    ) -> Self {
        Self {
            id: Ulid::new().to_string(),
            parent_id,
            order,
            node_type,
            title: title.into(),
            icon,
            label_id: None,
            status_id: None,
            include_in_compile: true,
            section_type: None,
        }
    }

    pub fn new_text(title: impl Into<String>, parent_id: Option<String>, order: i64) -> Self {
        Self::base(
            title,
            parent_id,
            order,
            NodeType::Text,
            Some("file-text".to_string()),
        )
    }

    pub fn new_scene(title: impl Into<String>, parent_id: Option<String>, order: i64) -> Self {
        let mut node = Self::new_text(title, parent_id, order);
        node.section_type = Some(SectionType::Scene);
        node
    }

    pub fn new_folder(title: impl Into<String>, parent_id: Option<String>, order: i64) -> Self {
        Self::base(
            title,
            parent_id,
            order,
            NodeType::Folder,
            Some("folder".to_string()),
        )
    }

    pub fn new_chapter(title: impl Into<String>, parent_id: Option<String>, order: i64) -> Self {
        let mut node = Self::new_folder(title, parent_id, order);
        node.icon = Some("book-open".to_string());
        node.section_type = Some(SectionType::Chapter);
        node
    }

    pub fn new_codex_folder(
        title: impl Into<String>,
        parent_id: Option<String>,
        order: i64,
    ) -> Self {
        Self::base(
            title,
            parent_id,
            order,
            NodeType::Codex,
            Some("folder".to_string()),
        )
    }

    pub fn new_research_folder(
        title: impl Into<String>,
        parent_id: Option<String>,
        order: i64,
    ) -> Self {
        Self::base(
            title,
            parent_id,
            order,
            NodeType::Research,
            Some("library".to_string()),
        )
    }

    pub fn new_trash() -> Self {
        let mut node = Self::base(
            "Papierkorb",
            None,
            999_999,
            NodeType::Trash,
            Some("trash-2".to_string()),
        );

        node.include_in_compile = false;
        node
    }

    pub fn is_root(&self) -> bool {
        self.parent_id.is_none()
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct Binder {
    pub nodes: Vec<BinderNode>,
}

impl Default for Binder {
    fn default() -> Self {
        Self::new_default_manuscript()
    }
}

impl Binder {
    pub fn new(nodes: Vec<BinderNode>) -> Self {
        Self { nodes }
    }

    pub fn new_default_manuscript() -> Self {
        let mut manuscript = BinderNode::new_folder("Manuskript", None, 1000);
        manuscript.icon = Some("book".to_string());

        let chapter1 = BinderNode::new_chapter("Kapitel 1", Some(manuscript.id.clone()), 1000);

        let scene1 = BinderNode::new_scene("Szene 1", Some(chapter1.id.clone()), 1000);

        let chapter2 = BinderNode::new_chapter("Kapitel 2", Some(manuscript.id.clone()), 2000);

        let scene2 = BinderNode::new_scene("Szene 1", Some(chapter2.id.clone()), 1000);

        let mut characters = BinderNode::new_codex_folder("Figuren & Charaktere", None, 2000);
        characters.icon = Some("users".to_string());
        characters.include_in_compile = false;

        let mut world = BinderNode::new_codex_folder("Weltenbau & Schauplätze", None, 3000);
        world.icon = Some("globe".to_string());
        world.include_in_compile = false;

        let mut research = BinderNode::new_research_folder("Recherche & Notizen", None, 4000);
        research.icon = Some("library".to_string());
        research.include_in_compile = false;

        let trash = BinderNode::new_trash();

        Self {
            nodes: vec![
                manuscript, chapter1, scene1, chapter2, scene2, characters, world, research, trash,
            ],
        }
    }

    pub fn find_node(&self, id: &str) -> Option<&BinderNode> {
        self.nodes.iter().find(|n| n.id == id)
    }

    pub fn find_node_mut(&mut self, id: &str) -> Option<&mut BinderNode> {
        self.nodes.iter_mut().find(|n| n.id == id)
    }

    pub fn root_nodes(&self) -> Vec<&BinderNode> {
        let mut roots: Vec<&BinderNode> = self
            .nodes
            .iter()
            .filter(|n| n.parent_id.is_none())
            .collect();

        roots.sort_by_key(|n| n.order);
        roots
    }

    pub fn children(&self, parent_id: &str) -> Vec<&BinderNode> {
        let mut children: Vec<&BinderNode> = self
            .nodes
            .iter()
            .filter(|n| n.parent_id.as_deref() == Some(parent_id))
            .collect();

        children.sort_by_key(|n| n.order);
        children
    }

    pub fn descendant_ids(&self, id: &str) -> Vec<String> {
        let mut result = Vec::new();
        let mut visited = HashSet::new();
        let mut stack = vec![id.to_string()];

        visited.insert(id.to_string());

        while let Some(current) = stack.pop() {
            for child in self
                .nodes
                .iter()
                .filter(|n| n.parent_id.as_deref() == Some(current.as_str()))
            {
                if visited.insert(child.id.clone()) {
                    result.push(child.id.clone());
                    stack.push(child.id.clone());
                }
            }
        }

        result
    }

    pub fn is_descendant(&self, node_id: &str, ancestor_id: &str) -> bool {
        let mut visited = HashSet::new();
        let mut current_id = node_id.to_string();

        while let Some(node) = self.find_node(&current_id) {
            if !visited.insert(current_id.clone()) {
                return false;
            }

            match &node.parent_id {
                Some(parent_id) if parent_id == ancestor_id => return true,
                Some(parent_id) => current_id = parent_id.clone(),
                None => return false,
            }
        }

        false
    }

    pub fn is_in_trash(&self, id: &str) -> bool {
        let mut visited = HashSet::new();
        let mut current_id = id.to_string();

        while let Some(node) = self.find_node(&current_id) {
            if !visited.insert(current_id.clone()) {
                return false;
            }

            if node.node_type == NodeType::Trash {
                return true;
            }

            match &node.parent_id {
                Some(parent_id) => current_id = parent_id.clone(),
                None => return false,
            }
        }

        false
    }

    pub fn trash_id(&self) -> Option<String> {
        self.nodes
            .iter()
            .find(|n| n.node_type == NodeType::Trash)
            .map(|n| n.id.clone())
    }

    pub fn ensure_trash(&mut self) -> String {
        if let Some(id) = self.trash_id() {
            return id;
        }

        let trash = BinderNode::new_trash();
        let id = trash.id.clone();

        self.nodes.push(trash);
        id
    }

    pub fn add_node(&mut self, node: BinderNode) {
        self.nodes.push(node);
    }

    pub fn try_add_node(&mut self, node: BinderNode) -> bool {
        if self.find_node(&node.id).is_some() {
            return false;
        }

        if let Some(parent_id) = &node.parent_id
            && self.find_node(parent_id).is_none()
        {
            return false;
        }

        self.nodes.push(node);
        true
    }

    pub fn rename_node(&mut self, id: &str, new_title: &str) -> bool {
        let new_title = new_title.trim();

        if new_title.is_empty() {
            return false;
        }

        if let Some(node) = self.find_node_mut(id) {
            node.title = new_title.to_string();
            true
        } else {
            false
        }
    }

    pub fn next_child_order(&self, parent_id: Option<&str>) -> i64 {
        let max_order = self
            .nodes
            .iter()
            .filter(|n| n.parent_id.as_deref() == parent_id)
            .map(|n| n.order)
            .max()
            .unwrap_or(0);

        max_order + 1000
    }

    pub fn move_node(&mut self, id: &str, new_parent_id: Option<String>) -> bool {
        let (old_parent, node_type) = match self.find_node(id) {
            Some(node) => (node.parent_id.clone(), node.node_type),
            None => return false,
        };

        if node_type == NodeType::Trash {
            return false;
        }

        if old_parent == new_parent_id {
            return true;
        }

        if let Some(parent_id) = &new_parent_id {
            if parent_id == id {
                return false;
            }

            if self.find_node(parent_id).is_none() {
                return false;
            }

            if self.is_descendant(parent_id, id) {
                return false;
            }
        }

        let order = self.next_child_order(new_parent_id.as_deref());

        if let Some(node) = self.find_node_mut(id) {
            node.parent_id = new_parent_id;
            node.order = order;
            true
        } else {
            false
        }
    }

    pub fn move_to_trash(&mut self, id: &str) -> bool {
        let trash_id = self.ensure_trash();

        if id == trash_id.as_str() {
            return false;
        }

        if self.is_in_trash(id) {
            return false;
        }

        if !self.move_node(id, Some(trash_id.clone())) {
            return false;
        }

        let mut ids = vec![id.to_string()];
        ids.extend(self.descendant_ids(id));

        for node_id in ids {
            if let Some(node) = self.find_node_mut(&node_id) {
                node.include_in_compile = false;
            }
        }

        true
    }

    pub fn restore_from_trash(&mut self, id: &str, target_parent_id: Option<String>) -> bool {
        if !self.is_in_trash(id) {
            return false;
        }

        if let Some(parent_id) = &target_parent_id {
            let parent_is_trash = self
                .find_node(parent_id)
                .map(|n| n.node_type == NodeType::Trash)
                .unwrap_or(false);

            if parent_is_trash {
                return false;
            }
        }

        if !self.move_node(id, target_parent_id) {
            return false;
        }

        if let Some(node) = self.find_node_mut(id) {
            node.include_in_compile = true;
        }

        true
    }

    pub fn delete_permanently(&mut self, id: &str) -> bool {
        let node_type = self.find_node(id).map(|n| n.node_type);

        if node_type.is_none() || node_type == Some(NodeType::Trash) {
            return false;
        }

        let mut ids: HashSet<String> = self.descendant_ids(id).into_iter().collect();
        ids.insert(id.to_string());

        let before = self.nodes.len();

        self.nodes.retain(|n| !ids.contains(&n.id));

        self.nodes.len() != before
    }

    pub fn sort_by_order(&mut self) {
        self.nodes
            .sort_by(|a, b| a.order.cmp(&b.order).then_with(|| a.title.cmp(&b.title)));
    }
}
