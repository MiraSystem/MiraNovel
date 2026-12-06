use crate::core::fonts::FontScanner;

#[tauri::command]
pub(crate) fn get_system_fonts() -> Result<Vec<String>, String> {
    Ok(FontScanner::get_system_fonts())
}
