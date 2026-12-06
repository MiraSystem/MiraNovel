use crate::core::dictionary::{DictionaryEngine, DictionaryInfo, DictionaryLookupResult};

#[tauri::command]
pub fn dictionary_lookup(lang: String, query: String) -> Result<DictionaryLookupResult, String> {
    Ok(DictionaryEngine::lookup(&lang, &query))
}

#[tauri::command]
pub fn dictionary_get_info(lang: String) -> Result<DictionaryInfo, String> {
    Ok(DictionaryEngine::get_info(&lang))
}
