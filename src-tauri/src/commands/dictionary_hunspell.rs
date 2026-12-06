use crate::core::dictionary::hunspell::HunspellProvider;
use crate::core::dictionary::hunspell_models::{
    DictionaryStatus, HunspellCatalogV2, LanguageComponent,
};

#[tauri::command]
pub async fn dictionary_hunspell_get_catalog(
    catalog_url: Option<String>,
) -> Result<HunspellCatalogV2, String> {
    HunspellProvider::fetch_catalog(catalog_url.as_deref()).await
}

#[tauri::command]
pub fn dictionary_hunspell_list_status(
    catalog: Option<HunspellCatalogV2>,
) -> Result<Vec<DictionaryStatus>, String> {
    Ok(HunspellProvider::list_dictionary_status(catalog.as_ref()))
}

#[tauri::command]
pub async fn dictionary_hunspell_install_component(
    lang_code: String,
    component: LanguageComponent,
) -> Result<String, String> {
    HunspellProvider::install_component(&lang_code, &component).await
}

#[tauri::command]
pub fn dictionary_hunspell_uninstall(lang_code: String) -> Result<String, String> {
    HunspellProvider::uninstall_language(&lang_code)
}
