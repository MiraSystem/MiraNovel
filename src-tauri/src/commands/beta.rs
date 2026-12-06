use super::validation::validate_project_path;
use crate::core::beta::{
    BetaExportResult, BetaFeedbackBatch, BetaImportReport, export_beta_package_internal,
    import_beta_feedback_internal, list_beta_feedback_internal,
};
use crate::core::compile::models::CompileOptions;
use std::path::Path;

#[tauri::command(async)]
pub fn export_beta_package(
    project_dir: String,
    options: CompileOptions,
    output_file: String,
    reader_name: Option<String>,
) -> Result<BetaExportResult, String> {
    let proj_path = validate_project_path(Path::new(&project_dir))?;
    let out_path = Path::new(&output_file);
    export_beta_package_internal(&proj_path, options, out_path, reader_name)
        .map_err(|e| e.to_string())
}

#[tauri::command(async)]
pub fn import_beta_feedback(
    project_dir: String,
    feedback_path: String,
) -> Result<BetaImportReport, String> {
    let proj_path = validate_project_path(Path::new(&project_dir))?;
    let fb_path = Path::new(&feedback_path);
    import_beta_feedback_internal(&proj_path, fb_path).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn list_beta_feedback(project_dir: String) -> Result<Vec<BetaFeedbackBatch>, String> {
    let proj_path = validate_project_path(Path::new(&project_dir))?;
    list_beta_feedback_internal(&proj_path).map_err(|e| e.to_string())
}
