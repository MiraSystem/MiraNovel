use crate::core::error::CoreResult;
use crate::core::io::ProjectIo;
use crate::core::models::NodeType;
use rusqlite::{Connection, params};
use serde::{Deserialize, Serialize};
use std::fs;
use std::path::{Path, PathBuf};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SearchResult {
    pub node_id: String,
    pub title: String,
    pub snippet: String,
    pub match_count: usize,
}

pub struct IndexDb {
    conn: Connection,
    project_dir: PathBuf,
}

impl IndexDb {
    /// Öffnet die SQLite-Indexdatenbank oder erstellt sie neu, falls nicht vorhanden.
    pub fn open_or_create(project_dir: &Path) -> CoreResult<Self> {
        let cache_dir = project_dir.join(".cache");
        if !cache_dir.exists() {
            fs::create_dir_all(&cache_dir)?;
        }

        let db_path = cache_dir.join("index.sqlite");
        let exists = db_path.exists();

        let conn = Connection::open(&db_path)?;

        // Optimierung (Fix 47): DDL nur beim allerersten Erstellen ausführen
        if !exists {
            Self::init_schema(&conn)?;
        }

        Ok(Self {
            conn,
            project_dir: project_dir.to_path_buf(),
        })
    }

    fn init_schema(conn: &Connection) -> CoreResult<()> {
        conn.execute_batch(
            "
            CREATE TABLE IF NOT EXISTS documents (
                node_id TEXT PRIMARY KEY,
                title TEXT NOT NULL,
                body TEXT NOT NULL,
                word_count INTEGER NOT NULL DEFAULT 0,
                char_count INTEGER NOT NULL DEFAULT 0
            );

            CREATE VIRTUAL TABLE IF NOT EXISTS documents_fts USING fts5(
                node_id UNINDEXED,
                title,
                body,
                tokenize='unicode61'
            );
            ",
        )?;
        Ok(())
    }

    /// Indiziert ein einzelnes Dokument und aktualisiert die Volltextsuche.
    pub fn index_document(
        &self,
        node_id: &str,
        title: &str,
        body: &str,
        word_count: usize,
        char_count: usize,
    ) -> CoreResult<()> {
        self.conn.execute(
            "INSERT OR REPLACE INTO documents (node_id, title, body, word_count, char_count)
             VALUES (?1, ?2, ?3, ?4, ?5)",
            params![node_id, title, body, word_count as i64, char_count as i64],
        )?;

        self.conn.execute(
            "DELETE FROM documents_fts WHERE node_id = ?1",
            params![node_id],
        )?;

        self.conn.execute(
            "INSERT INTO documents_fts (node_id, title, body) VALUES (?1, ?2, ?3)",
            params![node_id, title, body],
        )?;

        Ok(())
    }

    /// Führt eine Volltextsuche über alle indizierten Dokumente aus.
    pub fn search(&self, query: &str) -> CoreResult<Vec<SearchResult>> {
        let trimmed = query.trim();
        if trimmed.is_empty() {
            return Ok(Vec::new());
        }

        // Bereinige und formatiere die FTS5-Suchanfrage
        let sanitized = trimmed.replace('"', "\"\"");
        let fts_query = format!("\"{}\"", sanitized);

        let mut stmt = self.conn.prepare(
            "SELECT node_id, title, snippet(documents_fts, 2, '<b>', '</b>', '...', 15) as snip
             FROM documents_fts
             WHERE documents_fts MATCH ?1
             ORDER BY rank",
        )?;

        let mut results = Vec::new();
        let query_lower = trimmed.to_lowercase();

        let rows = stmt.query_map(params![fts_query], |row| {
            let node_id: String = row.get(0)?;
            let title: String = row.get(1)?;
            let snippet: String = row.get(2)?;
            Ok((node_id, title, snippet))
        });

        match rows {
            Ok(mapped_rows) => {
                for (node_id, title, snippet) in mapped_rows.flatten() {
                    // Zähle Vorkommen im Body
                    let count: usize = self
                        .conn
                        .query_row(
                            "SELECT body FROM documents WHERE node_id = ?1",
                            params![node_id],
                            |r| r.get::<_, String>(0),
                        )
                        .map(|b| {
                            let b_lower = b.to_lowercase();
                            b_lower.matches(&query_lower).count()
                        })
                        .unwrap_or(1)
                        .max(1);

                    results.push(SearchResult {
                        node_id,
                        title,
                        snippet,
                        match_count: count,
                    });
                }
            }
            Err(_) => {
                // Fallback bei ungültigen FTS5-Syntax-Eingaben
                let mut fallback_stmt = self.conn.prepare(
                    "SELECT node_id, title, body FROM documents WHERE title LIKE ?1 OR body LIKE ?1",
                )?;
                let pattern = format!("%{}%", trimmed);
                let fallback_rows = fallback_stmt.query_map(params![pattern], |row| {
                    let node_id: String = row.get(0)?;
                    let title: String = row.get(1)?;
                    let body: String = row.get(2)?;
                    Ok((node_id, title, body))
                })?;

                for (node_id, title, body) in fallback_rows.flatten() {
                    let count = body.to_lowercase().matches(&query_lower).count().max(1);
                    let snippet = if body.len() > 100 {
                        format!("{}...", &body[..100])
                    } else {
                        body
                    };
                    results.push(SearchResult {
                        node_id,
                        title,
                        snippet,
                        match_count: count,
                    });
                }
            }
        }

        Ok(results)
    }

    /// Baut den Index für das gesamte Projekt vollständig neu auf.
    pub fn rebuild(project_dir: &Path) -> CoreResult<Self> {
        let db_path = project_dir.join(".cache").join("index.sqlite");
        if db_path.exists() {
            let _ = fs::remove_file(&db_path);
        }

        let db = Self::open_or_create(project_dir)?;
        let (_, binder) = ProjectIo::open_project(project_dir)?;

        for node in binder.nodes {
            if node.node_type == NodeType::Text
                && let Ok(doc) = ProjectIo::load_miramark(project_dir, &node.id)
            {
                let _ = db.index_document(
                    &node.id,
                    &node.title,
                    &doc.body,
                    doc.frontmatter.word_count,
                    doc.frontmatter.char_count,
                );
            }
        }

        Ok(db)
    }

    pub fn project_dir(&self) -> &Path {
        &self.project_dir
    }
}
