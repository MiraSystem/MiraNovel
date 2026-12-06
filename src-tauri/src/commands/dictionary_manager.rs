use crate::core::dictionary::importer::{
    ImportResult, SynonymRecord, create_sqlite_database, parse_dictionary_content,
};
use std::path::{Path, PathBuf};

#[tauri::command]
pub fn dictionary_parse_preview(
    content: String,
    format: String,
    language: String,
) -> Result<Vec<SynonymRecord>, String> {
    let records = parse_dictionary_content(&content, &format, &language)?;
    // Für die Vorschau maximal 100 Zeilen zurückgeben
    Ok(records.into_iter().take(100).collect())
}

#[allow(clippy::too_many_arguments)]
#[tauri::command]
pub fn dictionary_create_database(
    target_path: String,
    language: String,
    content: String,
    format: String,
    source: String,
    license: String,
    source_url: String,
    overwrite: bool,
) -> Result<ImportResult, String> {
    let records = parse_dictionary_content(&content, &format, &language)?;
    let dest = PathBuf::from(&target_path);

    let (groups_count, terms_count) = create_sqlite_database(
        &dest,
        &language,
        &records,
        &source,
        &license,
        &source_url,
        overwrite,
    )?;

    Ok(ImportResult {
        success: true,
        target_path: target_path.clone(),
        groups_count,
        terms_count,
        message: format!(
            "Wörterbuch erfolgreich erstellt: {} Synonymgruppen, {} Worteinträge.",
            groups_count, terms_count
        ),
    })
}

#[tauri::command]
pub fn dictionary_get_default_target_path(lang: String) -> Result<String, String> {
    let short_code = if lang.to_lowercase().starts_with("tr") {
        "tr"
    } else if lang.to_lowercase().starts_with("de") {
        "de"
    } else {
        "en"
    };

    let target = Path::new("src-tauri")
        .join("resources")
        .join("dict")
        .join(short_code)
        .join(format!("dilek_{}.db", short_code));

    Ok(target.to_string_lossy().to_string())
}
