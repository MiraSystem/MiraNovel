use std::path::{Path, PathBuf};

/// Validiert, dass das Projektverzeichnis existiert und kanonisiert den Pfad.
pub(crate) fn validate_project_path(path: &Path) -> Result<PathBuf, String> {
    if !path.exists() {
        return Err(format!(
            "Projektverzeichnis existiert nicht: {}",
            path.display()
        ));
    }
    path.canonicalize().map_err(|e| {
        format!(
            "Projektpfad konnte nicht aufgelöst werden ({}): {}",
            path.display(),
            e
        )
    })
}

/// Prüft, ob eine ID (Node-, Codex- oder Snapshot-ID) ausschließlich aus sicheren
/// Zeichen besteht und keine Pfadtraversierung (`..`, `/`, `\`) darstellt.
pub(crate) fn validate_node_id(node_id: &str) -> Result<(), String> {
    let trimmed = node_id.trim();
    if trimmed.is_empty()
        || trimmed.contains('/')
        || trimmed.contains('\\')
        || trimmed.contains("..")
        || trimmed.starts_with('.')
    {
        return Err(format!(
            "Ungültige ID (Pfadtraversierung unzulässig): '{}'",
            node_id
        ));
    }
    // Zusätzlicher Schutz: Nur alphanumerische Zeichen, Bindestriche und Unterstriche zulassen
    if !trimmed
        .chars()
        .all(|c| c.is_ascii_alphanumeric() || c == '-' || c == '_')
    {
        return Err(format!(
            "Ungültige ID (nur alphanumerische Zeichen, '-' und '_' erlaubt): '{}'",
            node_id
        ));
    }
    Ok(())
}

/// Validiert, dass ein Arbeitsbereich (work_dir) für Sitzungsrückgewinnung strikt
/// innerhalb des dafür vorgesehenen temporären Workspace-Basisverzeichnisses liegt.
pub(super) fn validate_workspace_dir(work_dir: &Path) -> Result<PathBuf, String> {
    let base_temp = std::env::temp_dir().join("miranovel_workspaces");
    let canonical_base = if base_temp.exists() {
        base_temp.canonicalize().map_err(|e| e.to_string())?
    } else {
        base_temp
    };

    if !work_dir.exists() {
        return Err(format!(
            "Arbeitskopie existiert nicht: {}",
            work_dir.display()
        ));
    }

    let canonical_work = work_dir
        .canonicalize()
        .map_err(|e| format!("Pfad konnte nicht aufgelöst werden: {}", e))?;

    if !canonical_work.starts_with(&canonical_base) {
        return Err(format!(
            "Sicherheitsverletzung: Arbeitsverzeichnis liegt außerhalb des Workspace-Ordners: {}",
            canonical_work.display()
        ));
    }

    Ok(canonical_work)
}
