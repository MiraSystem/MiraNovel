use super::validation::validate_project_path;
use crate::core::{self, CompileEngine};
use std::path::Path;

#[tauri::command]
pub(crate) async fn preview_compile(
    project_dir: String,
    options: core::compile::CompileOptions,
    max_sections: Option<usize>,
) -> Result<core::compile::CompileResult, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let path = validate_project_path(Path::new(&project_dir))?;
        CompileEngine::preview(&path, &options, max_sections).map_err(|e| e.to_string())
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
pub(crate) async fn compile_project(
    project_dir: String,
    options: core::compile::CompileOptions,
    output_file: String,
) -> Result<core::compile::CompileResult, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let path = validate_project_path(Path::new(&project_dir))?;
        let out_path = Path::new(&output_file);
        CompileEngine::compile(&path, &options, out_path).map_err(|e| e.to_string())
    })
    .await
    .map_err(|e| e.to_string())?
}
