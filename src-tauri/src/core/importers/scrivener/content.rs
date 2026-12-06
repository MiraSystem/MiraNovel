use super::rtf::RtfConverter;
use std::fs;
use std::path::Path;

#[derive(Debug, Clone, PartialEq)]
pub enum ContentResult {
    Found(String),
    Empty,
    NotFound,
}

pub struct ContentReader;

impl ContentReader {
    pub fn read_document_content(scriv_path: &Path, scriv_id: &str) -> ContentResult {
        // 1. Scrivener 2 / Data-Verzeichnis: content.rtf
        let rtf_path_v2 = scriv_path
            .join("Files")
            .join("Data")
            .join(scriv_id)
            .join("content.rtf");
        if rtf_path_v2.exists() {
            return Self::read_rtf_file(&rtf_path_v2);
        }

        // 2. Scrivener 3 / Docs-Verzeichnis: <id>.rtf
        let rtf_path_v3 = scriv_path
            .join("Files")
            .join("Docs")
            .join(format!("{}.rtf", scriv_id));
        if rtf_path_v3.exists() {
            return Self::read_rtf_file(&rtf_path_v3);
        }

        // 3. Reiner Text v2: content.txt
        let txt_path_v2 = scriv_path
            .join("Files")
            .join("Data")
            .join(scriv_id)
            .join("content.txt");
        if txt_path_v2.exists() {
            return Self::read_txt_file(&txt_path_v2);
        }

        // 4. Reiner Text v3: <id>.txt
        let txt_path_v3 = scriv_path
            .join("Files")
            .join("Docs")
            .join(format!("{}.txt", scriv_id));
        if txt_path_v3.exists() {
            return Self::read_txt_file(&txt_path_v3);
        }

        ContentResult::NotFound
    }

    fn read_rtf_file(path: &Path) -> ContentResult {
        match fs::read(path) {
            Ok(bytes) if bytes.is_empty() => ContentResult::Empty,
            Ok(bytes) => {
                let markdown = RtfConverter::bytes_to_markdown(&bytes);
                if markdown.is_empty() {
                    ContentResult::Empty
                } else {
                    ContentResult::Found(markdown)
                }
            }
            Err(_) => ContentResult::NotFound,
        }
    }

    fn read_txt_file(path: &Path) -> ContentResult {
        match fs::read(path) {
            Ok(bytes) if bytes.is_empty() => ContentResult::Empty,
            Ok(bytes) => {
                let text = String::from_utf8_lossy(&bytes).trim().to_string();
                if text.is_empty() {
                    ContentResult::Empty
                } else {
                    ContentResult::Found(text)
                }
            }
            Err(_) => ContentResult::NotFound,
        }
    }
}
