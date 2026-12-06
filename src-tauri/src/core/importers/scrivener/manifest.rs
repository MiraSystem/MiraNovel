use crate::core::error::{CoreError, CoreResult};
use quick_xml::events::Event;
use quick_xml::reader::Reader;
use std::fs;
use std::path::Path;

#[derive(Debug, Clone)]
pub struct RawBinderItem {
    pub scriv_id: String,
    pub node_type: String,
    pub title: String,
    pub parent_id: Option<String>,
    pub order_index: usize,
    pub include_in_compile: bool,
    pub section_type: Option<String>,
    pub status: Option<String>,
    pub label: Option<String>,
}

pub struct ManifestParser;

impl ManifestParser {
    pub fn parse_manifest(manifest_path: &Path) -> CoreResult<Vec<RawBinderItem>> {
        let xml_content =
            fs::read_to_string(manifest_path).map_err(|e| CoreError::InvalidProject {
                path: manifest_path.display().to_string(),
                message: format!("Scrivener-Manifest konnte nicht gelesen werden: {}", e),
            })?;

        let mut reader = Reader::from_str(&xml_content);
        reader.config_mut().trim_text(true);

        let mut items: Vec<RawBinderItem> = Vec::new();
        let mut parent_stack: Vec<String> = Vec::new();
        let mut current_tag = String::new();

        loop {
            match reader.read_event() {
                Ok(Event::Start(ref e)) => {
                    let tag_name = String::from_utf8_lossy(e.name().as_ref()).to_string();
                    if tag_name == "BinderItem" {
                        let (id, b_type) = Self::extract_attributes(e);
                        let parent_id = parent_stack.last().cloned();
                        let order = items.len();

                        items.push(RawBinderItem {
                            scriv_id: id.clone(),
                            node_type: b_type,
                            title: String::new(),
                            parent_id,
                            order_index: order,
                            include_in_compile: true,
                            section_type: None,
                            status: None,
                            label: None,
                        });
                        parent_stack.push(id);
                    }
                    current_tag = tag_name;
                }
                Ok(Event::Text(ref e)) => {
                    if let Some(last) = items.last_mut() {
                        let text = e.unescape().unwrap_or_default().to_string();
                        Self::apply_tag_text(last, &current_tag, &text);
                    }
                }
                Ok(Event::End(ref e)) => {
                    let tag_name = String::from_utf8_lossy(e.name().as_ref()).to_string();
                    if tag_name == "BinderItem" {
                        parent_stack.pop();
                    }
                    current_tag.clear();
                }
                Ok(Event::Eof) => break,
                Err(e) => {
                    return Err(CoreError::InvalidProject {
                        path: manifest_path.display().to_string(),
                        message: format!("XML-Syntaxfehler im Scrivener-Manifest: {}", e),
                    });
                }
                _ => {}
            }
        }

        for item in &mut items {
            if item.title.trim().is_empty() {
                item.title = "Unbenannt".to_string();
            }
        }

        Ok(items)
    }

    fn extract_attributes(e: &quick_xml::events::BytesStart) -> (String, String) {
        let mut id = String::new();
        let mut b_type = "Text".to_string();
        for attr in e.attributes().flatten() {
            if attr.key.as_ref() == b"ID" {
                id = String::from_utf8_lossy(&attr.value).to_string();
            } else if attr.key.as_ref() == b"Type" {
                b_type = String::from_utf8_lossy(&attr.value).to_string();
            }
        }
        (id, b_type)
    }

    fn apply_tag_text(item: &mut RawBinderItem, tag: &str, text: &str) {
        match tag {
            "Title" if item.title.is_empty() => {
                item.title = text.to_string();
            }
            "IncludeInCompile" => {
                item.include_in_compile = text.eq_ignore_ascii_case("yes");
            }
            "SectionType" => {
                item.section_type = Some(text.to_string());
            }
            "Status" | "StatusID" => {
                item.status = Some(text.to_string());
            }
            "Label" | "LabelID" => {
                item.label = Some(text.to_string());
            }
            _ => {}
        }
    }
}
