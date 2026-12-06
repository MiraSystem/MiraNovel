use tauri::Manager;
use tauri_plugin_dialog::DialogExt;

#[tauri::command]
pub(crate) async fn pick_folder(
    app: tauri::AppHandle,
    title: Option<String>,
    default_path: Option<String>,
) -> Result<Option<String>, String> {
    let mut builder = app.dialog().file();
    if let Some(window) = app.get_webview_window("main") {
        builder = builder.set_parent(&window);
    }
    if let Some(t) = title {
        builder = builder.set_title(t);
    }
    if let Some(dp) = default_path {
        builder = builder.set_directory(std::path::PathBuf::from(dp));
    }
    let (tx, mut rx) = tauri::async_runtime::channel(1);
    builder.pick_folder(move |folder| {
        let _ = tx.blocking_send(
            folder
                .and_then(|p| p.into_path().ok())
                .map(|p| p.to_string_lossy().to_string()),
        );
    });
    rx.recv().await.ok_or_else(|| "Dialog closed".to_string())
}

#[tauri::command]
pub(crate) async fn pick_project(
    app: tauri::AppHandle,
    title: Option<String>,
    default_path: Option<String>,
) -> Result<Option<String>, String> {
    let mut builder = app.dialog().file();
    if let Some(window) = app.get_webview_window("main") {
        builder = builder.set_parent(&window);
    }
    if let Some(t) = title {
        builder = builder.set_title(t);
    }
    if let Some(dp) = default_path {
        builder = builder.set_directory(std::path::PathBuf::from(dp));
    }
    let (tx, mut rx) = tauri::async_runtime::channel(1);
    builder.pick_folder(move |folder| {
        let _ = tx.blocking_send(
            folder
                .and_then(|p| p.into_path().ok())
                .map(|p| p.to_string_lossy().to_string()),
        );
    });
    let selected = rx.recv().await.ok_or_else(|| "Dialog closed".to_string())?;
    if let Some(path_str) = selected {
        let path = std::path::Path::new(&path_str);
        if path.is_dir()
            && !path.join("project.json").exists()
            && let Some(parent) = path.parent().filter(|p| p.join("project.json").exists())
        {
            return Ok(Some(parent.to_string_lossy().to_string()));
        }
        return Ok(Some(path_str));
    }
    Ok(None)
}

#[tauri::command]
pub(crate) async fn pick_project_file(
    app: tauri::AppHandle,
    title: Option<String>,
    default_path: Option<String>,
) -> Result<Option<String>, String> {
    let mut builder = app.dialog().file();
    if let Some(window) = app.get_webview_window("main") {
        builder = builder.set_parent(&window);
    }
    if let Some(t) = title {
        builder = builder.set_title(t);
    }
    if let Some(dp) = default_path {
        builder = builder.set_directory(std::path::PathBuf::from(dp));
    }
    builder = builder
        .add_filter(
            "Alle unterstützten Projektdateien (*.miranovel, project.json, *.zip)",
            &["miranovel", "json", "zip"],
        )
        .add_filter("Projektkonfiguration (project.json)", &["json"])
        .add_filter(
            "MiraNovel Archive (*.miranovel, *.zip)",
            &["miranovel", "zip"],
        )
        .add_filter("Alle Dateien (*.*)", &["*"]);
    let (tx, mut rx) = tauri::async_runtime::channel(1);
    builder.pick_file(move |file| {
        let _ = tx.blocking_send(
            file.and_then(|p| p.into_path().ok())
                .map(|p| p.to_string_lossy().to_string()),
        );
    });
    let selected = rx.recv().await.ok_or_else(|| "Dialog closed".to_string())?;
    if let Some(path_str) = selected {
        let path = std::path::Path::new(&path_str);
        if path.is_file() {
            match path.file_name().and_then(|n| n.to_str()) {
                Some("project.json") | Some("binder.json") => {
                    if let Some(parent) = path.parent() {
                        return Ok(Some(parent.to_string_lossy().to_string()));
                    }
                }
                _ => {}
            }
        } else if path.is_dir() {
            if path.join("project.json").exists() {
                return Ok(Some(path.to_string_lossy().to_string()));
            }
            if let Some(parent) = path.parent().filter(|p| p.join("project.json").exists()) {
                return Ok(Some(parent.to_string_lossy().to_string()));
            }
        }
        return Ok(Some(path_str));
    }
    Ok(None)
}

#[tauri::command]
pub(crate) async fn pick_export_file(
    app: tauri::AppHandle,
    title: Option<String>,
    default_file_name: Option<String>,
    default_dir: Option<String>,
    extension: Option<String>,
) -> Result<Option<String>, String> {
    let mut builder = app.dialog().file();
    if let Some(window) = app.get_webview_window("main") {
        builder = builder.set_parent(&window);
    }
    if let Some(t) = title {
        builder = builder.set_title(t);
    }
    if let Some(dir) = default_dir.filter(|dir| !dir.trim().is_empty()) {
        let path = std::path::PathBuf::from(dir);
        if path.is_dir() {
            builder = builder.set_directory(path);
        }
    }
    if let Some(name) = default_file_name.filter(|name| !name.trim().is_empty()) {
        builder = builder.set_file_name(name);
    }

    let filter_extension = extension
        .unwrap_or_else(|| "txt".to_string())
        .trim_start_matches('.')
        .to_ascii_lowercase();
    if !filter_extension.is_empty() {
        builder = builder
            .add_filter(
                format!(
                    "{} (*.{})",
                    filter_extension.to_uppercase(),
                    filter_extension
                ),
                &[filter_extension.as_str()],
            )
            .add_filter("Alle Dateien (*.*)", &["*"]);
    }

    let (tx, mut rx) = tauri::async_runtime::channel(1);
    builder.save_file(move |file| {
        let _ = tx.blocking_send(
            file.and_then(|p| p.into_path().ok())
                .map(|p| p.to_string_lossy().to_string()),
        );
    });
    let selected = rx.recv().await.ok_or_else(|| "Dialog closed".to_string())?;
    let Some(path_str) = selected else {
        return Ok(None);
    };

    let mut path = std::path::PathBuf::from(path_str);
    if path.extension().is_none() && !filter_extension.is_empty() {
        path.set_extension(&filter_extension);
    }
    Ok(Some(path.to_string_lossy().to_string()))
}
