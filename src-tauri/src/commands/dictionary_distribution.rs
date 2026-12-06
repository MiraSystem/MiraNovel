use crate::core::dictionary::distribution::DistributionService;
use crate::core::dictionary::distribution_models::{
    Catalog, CatalogPackage, InstalledDictionaryInfo,
};

pub const DEFAULT_CATALOG_URL: &str =
    "https://raw.githubusercontent.com/mirasystems/miranovel-dictionaries/main/catalog.json";

#[tauri::command]
pub async fn dictionary_distribution_fetch_catalog(
    catalog_url: Option<String>,
) -> Result<Catalog, String> {
    let url = catalog_url.unwrap_or_else(|| DEFAULT_CATALOG_URL.to_string());
    DistributionService::fetch_catalog(&url).await
}

#[tauri::command]
pub fn dictionary_distribution_list_installed(
    catalog: Option<Catalog>,
) -> Result<Vec<InstalledDictionaryInfo>, String> {
    Ok(DistributionService::list_installed(catalog.as_ref()))
}

#[tauri::command]
pub async fn dictionary_distribution_install(pkg: CatalogPackage) -> Result<String, String> {
    DistributionService::install_package(&pkg).await
}

#[tauri::command]
pub fn dictionary_distribution_uninstall(pkg_id: String) -> Result<String, String> {
    DistributionService::uninstall_package(&pkg_id)
}
