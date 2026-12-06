use super::manifest::RawBinderItem;
use super::rtf::RtfConverter;
use crate::core::models::DocumentMeta;
use std::collections::HashMap;
use std::fs;
use std::path::Path;

pub struct MetadataReader;

impl MetadataReader {
    pub fn build_document_meta(
        scriv_path: &Path,
        item: &RawBinderItem,
        node_id: &str,
    ) -> DocumentMeta {
        let synopsis = Self::read_synopsis(scriv_path, &item.scriv_id).unwrap_or_default();
        let notes = Self::read_notes(scriv_path, &item.scriv_id).unwrap_or_default();

        let mut custom = HashMap::new();
        if let Some(ref label) = item.label {
            custom.insert("scrivener_label".to_string(), label.clone());
        }
        if let Some(ref sec) = item.section_type {
            custom.insert("scrivener_section_type".to_string(), sec.clone());
        }

        DocumentMeta {
            node_id: node_id.to_string(),
            synopsis,
            notes,
            keywords: Vec::new(),
            status: item.status.clone(),
            custom,
            ..Default::default()
        }
    }

    fn read_synopsis(scriv_path: &Path, scriv_id: &str) -> Option<String> {
        let syn_v2 = scriv_path
            .join("Files")
            .join("Data")
            .join(scriv_id)
            .join("synopsis.txt");
        if syn_v2.exists() {
            return fs::read_to_string(syn_v2)
                .ok()
                .map(|s| s.trim().to_string());
        }

        let syn_v3 = scriv_path
            .join("Files")
            .join("Docs")
            .join(format!("{}_synopsis.txt", scriv_id));
        if syn_v3.exists() {
            return fs::read_to_string(syn_v3)
                .ok()
                .map(|s| s.trim().to_string());
        }

        None
    }

    fn read_notes(scriv_path: &Path, scriv_id: &str) -> Option<String> {
        let notes_rtf_v2 = scriv_path
            .join("Files")
            .join("Data")
            .join(scriv_id)
            .join("notes.rtf");
        if let Ok(bytes) = fs::read(&notes_rtf_v2) {
            let text = RtfConverter::bytes_to_markdown(&bytes);
            if !text.is_empty() {
                return Some(text);
            }
        }

        let notes_txt_v2 = scriv_path
            .join("Files")
            .join("Data")
            .join(scriv_id)
            .join("notes.txt");
        if notes_txt_v2.exists() {
            return fs::read_to_string(notes_txt_v2)
                .ok()
                .map(|s| s.trim().to_string());
        }

        None
    }
}
