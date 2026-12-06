//! Echte Auftragsverwaltung für `lektorat_analyze` / `lektorat_cancel`.
//!
//! Requests registrieren sich vor Prüfung ihrer Blocks; `lektorat_cancel`
//! markiert eine `request_id` als gekündigt. `analyze` prüft vor jedem Block
//! und bricht mit `REQUEST_CANCELLED` ab. Damit kein Schreibzugriff auf eine
//! überawait gehaltene `RwLock`-Guard nötig ist, genügt ein `Mutex<HashSet>`.

use std::collections::HashSet;
use std::sync::{Mutex, OnceLock};

fn cancelled() -> &'static Mutex<HashSet<String>> {
    static CANCELLED: OnceLock<Mutex<HashSet<String>>> = OnceLock::new();
    CANCELLED.get_or_init(|| Mutex::new(HashSet::new()))
}

pub struct Cancellation;

impl Cancellation {
    /// Markiert einen laufenden Request als gekündigt. Idempotent.
    pub fn cancel(request_id: &str) {
        if request_id.is_empty() {
            return;
        }
        if let Ok(mut set) = cancelled().lock() {
            set.insert(request_id.to_string());
        }
    }

    /// Prüft und entfernt das Cancel-Flag für einen Request (konsumierend).
    pub fn take(request_id: &str) -> bool {
        if request_id.is_empty() {
            return false;
        }
        cancelled()
            .lock()
            .ok()
            .and_then(|mut set| set.take(request_id))
            .is_some()
    }

    /// Nur prüfen, ohne Flag zu entfernen (für Zwischenchecks im Loop).
    pub fn is_cancelled(request_id: &str) -> bool {
        if request_id.is_empty() {
            return false;
        }
        cancelled()
            .lock()
            .ok()
            .map(|set| set.contains(request_id))
            .unwrap_or(false)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn cancel_and_take_roundtrip() {
        Cancellation::cancel("req-c1");
        assert!(Cancellation::is_cancelled("req-c1"));
        assert!(Cancellation::take("req-c1"));
        assert!(!Cancellation::is_cancelled("req-c1"));
        // take entsorgt
        assert!(!Cancellation::take("req-c1"));
    }

    #[test]
    fn unknown_id_is_not_cancelled() {
        assert!(!Cancellation::is_cancelled("req-never-registered"));
    }

    #[test]
    fn empty_id_is_ignored() {
        Cancellation::cancel("");
        assert!(!Cancellation::is_cancelled(""));
    }
}
