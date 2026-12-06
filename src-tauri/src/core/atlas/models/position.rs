use serde::{Deserialize, Serialize};

/// Gespeicherte Position eines Knotens in der Beziehungsgrafik.
///
/// Positionen sind bewusst von den Beziehungsdaten getrennt, damit sich
/// Beziehungen ändern können, ohne das Layout zu verlieren.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct NodePosition {
    pub entity_id: String,

    #[serde(default)]
    pub x: f64,

    #[serde(default)]
    pub y: f64,

    #[serde(default)]
    pub pinned: bool,
}

impl NodePosition {
    pub fn new(entity_id: impl Into<String>, x: f64, y: f64) -> Self {
        Self {
            entity_id: entity_id.into(),
            x,
            y,
            pinned: false,
        }
    }
}
