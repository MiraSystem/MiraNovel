use crate::core::error::{CoreError, CoreResult};
use crate::core::io::atomic::{read_to_string, write_atomic_str};
use crate::core::io::project_io::ProjectIo;
use chrono::Utc;
use serde::{Deserialize, Serialize};
use std::fs;
use std::path::Path;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SnapshotMeta {
    pub node_id: String,
    pub timestamp: String,
    pub description: Option<String>,
    pub word_count: usize,
}

pub struct SnapshotIo;

impl SnapshotIo {
    pub fn create_snapshot(
        project_dir: &Path,
        node_id: &str,
        description: Option<String>,
    ) -> CoreResult<SnapshotMeta> {
        let current_doc = ProjectIo::load_miramark(project_dir, node_id)?;
        let snapshot_dir = project_dir.join("snapshots").join(node_id);
        fs::create_dir_all(&snapshot_dir)?;

        let timestamp = Utc::now().format("%Y%m%dT%H%M%S_%3fZ").to_string();
        let file_path = snapshot_dir.join(format!("{}.md", timestamp));

        let content_to_save = current_doc.serialize()?;
        write_atomic_str(&file_path, &content_to_save)?;

        // Optional description sidecar
        if let Some(desc) = &description {
            let desc_file = snapshot_dir.join(format!("{}.desc", timestamp));
            let _ = write_atomic_str(&desc_file, desc);
        }

        // Max 50 Snapshots pro Dokument vorhalten (Retention)
        Self::prune_snapshots(project_dir, node_id, 50)?;

        Ok(SnapshotMeta {
            node_id: node_id.to_string(),
            timestamp,
            description,
            word_count: current_doc.frontmatter.word_count,
        })
    }

    /// Beschränkt die Anzahl der Snapshots auf `max_keep` und entfernt ältere Snapshots
    pub fn prune_snapshots(project_dir: &Path, node_id: &str, max_keep: usize) -> CoreResult<()> {
        let snapshot_dir = project_dir.join("snapshots").join(node_id);
        if !snapshot_dir.exists() {
            return Ok(());
        }

        let snapshots = Self::list_snapshots(project_dir, node_id)?;
        if snapshots.len() > max_keep {
            for old in &snapshots[max_keep..] {
                let md_file = snapshot_dir.join(format!("{}.md", old.timestamp));
                let desc_file = snapshot_dir.join(format!("{}.desc", old.timestamp));
                let _ = fs::remove_file(md_file);
                let _ = fs::remove_file(desc_file);
            }
        }
        Ok(())
    }

    pub fn list_snapshots(project_dir: &Path, node_id: &str) -> CoreResult<Vec<SnapshotMeta>> {
        let snapshot_dir = project_dir.join("snapshots").join(node_id);
        if !snapshot_dir.exists() {
            return Ok(Vec::new());
        }

        let mut results = Vec::new();
        for entry in fs::read_dir(&snapshot_dir)? {
            let entry = entry?;
            let path = entry.path();
            if path.extension().and_then(|s| s.to_str()) == Some("md") {
                let file_stem = path
                    .file_stem()
                    .and_then(|s| s.to_str())
                    .unwrap_or_default();
                let desc_path = snapshot_dir.join(format!("{}.desc", file_stem));
                let description = if desc_path.exists() {
                    read_to_string(&desc_path).ok()
                } else {
                    None
                };

                let content = read_to_string(&path).unwrap_or_default();
                let word_count =
                    if let Some(parsed) = crate::core::models::ParsedMiraMark::parse(&content) {
                        if parsed.frontmatter.word_count > 0 {
                            parsed.frontmatter.word_count
                        } else {
                            parsed.body.split_whitespace().count()
                        }
                    } else {
                        content.split_whitespace().count()
                    };

                results.push(SnapshotMeta {
                    node_id: node_id.to_string(),
                    timestamp: file_stem.to_string(),
                    description,
                    word_count,
                });
            }
        }

        results.sort_by(|a, b| b.timestamp.cmp(&a.timestamp));
        Ok(results)
    }

    pub fn read_snapshot(project_dir: &Path, node_id: &str, timestamp: &str) -> CoreResult<String> {
        let file_path = project_dir
            .join("snapshots")
            .join(node_id)
            .join(format!("{}.md", timestamp));

        if !file_path.exists() {
            return Err(CoreError::DocumentNotFound(format!(
                "Snapshot {} nicht gefunden",
                timestamp
            )));
        }

        read_to_string(&file_path)
    }

    pub fn restore_snapshot(project_dir: &Path, node_id: &str, timestamp: &str) -> CoreResult<()> {
        let snapshot_content = Self::read_snapshot(project_dir, node_id, timestamp)?;
        let parsed =
            crate::core::models::ParsedMiraMark::parse(&snapshot_content).ok_or_else(|| {
                CoreError::InvalidProject {
                    path: format!("Snapshot {}", timestamp),
                    message: "Snapshot enthält kein gültiges MiraMark-Format".into(),
                }
            })?;

        // Before replacing, take automatic backup snapshot; fail safe if backup fails
        Self::create_snapshot(
            project_dir,
            node_id,
            Some("Automatischer Snapshot vor Rollback".into()),
        )?;

        // Save restored content
        ProjectIo::save_miramark(project_dir, node_id, &parsed)?;
        Ok(())
    }
}
