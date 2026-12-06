use crate::core::atlas::models::Relationship;
use std::collections::HashMap;

/// Gruppiert Beziehungs-IDs nach beteiligten Figuren.
pub fn relationship_ids_by_character(
    relationships: &[Relationship],
) -> HashMap<String, Vec<String>> {
    let mut map: HashMap<String, Vec<String>> = HashMap::new();
    for relationship in relationships {
        for character_id in [
            &relationship.source_character_id,
            &relationship.target_character_id,
        ] {
            if character_id.trim().is_empty() {
                continue;
            }
            let entry = map.entry(character_id.clone()).or_default();
            if !entry.contains(&relationship.id) {
                entry.push(relationship.id.clone());
            }
        }
    }
    for ids in map.values_mut() {
        ids.sort();
    }
    map
}

pub fn relationships_for_character<'a>(
    relationships: &'a [Relationship],
    character_id: &str,
) -> Vec<&'a Relationship> {
    relationships
        .iter()
        .filter(|relationship| {
            relationship.source_character_id == character_id
                || relationship.target_character_id == character_id
        })
        .collect()
}

/// Liefert Paare von Beziehungen mit identischem Duplikatschlüssel.
pub fn duplicate_groups(relationships: &[Relationship]) -> Vec<Vec<&Relationship>> {
    let mut groups: HashMap<String, Vec<&Relationship>> = HashMap::new();
    for relationship in relationships {
        groups
            .entry(relationship.duplicate_key())
            .or_default()
            .push(relationship);
    }
    groups
        .into_values()
        .filter(|group| group.len() > 1)
        .collect()
}

/// Prüft ausschließlich ausdrücklich definierte, unvereinbare Beziehungstypen.
///
/// Es werden bewusst nur klare Gegensätze gemeldet. Komplexe oder ambivalente
/// Beziehungen (z. B. Liebe und Feindschaft) bleiben der Bewertung des Autors
/// überlassen und erzeugen keinen sicheren Fehler.
pub fn is_conflicting_type(a: &str, b: &str) -> bool {
    fn positive(value: &str) -> bool {
        matches!(
            value,
            "friend" | "freund" | "freundschaft" | "ally" | "verbuendet" | "verbündet"
        )
    }
    fn negative(value: &str) -> bool {
        matches!(
            value,
            "enemy" | "feind" | "feindschaft" | "rival" | "rivale"
        )
    }

    let a = a.trim().to_lowercase();
    let b = b.trim().to_lowercase();
    (positive(&a) && negative(&b)) || (negative(&a) && positive(&b))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn duplicate_detection_respects_direction() {
        let mut a = Relationship::new("a", "b", "friend");
        a.id = "1".into();
        let mut b = Relationship::new("b", "a", "Friend");
        b.id = "2".into();
        assert_eq!(duplicate_groups(&[a.clone(), b.clone()])[0].len(), 2);

        a.directed = true;
        b.directed = true;
        assert!(duplicate_groups(&[a, b]).is_empty());
    }

    #[test]
    fn only_clear_opposites_conflict() {
        assert!(is_conflicting_type("friend", "enemy"));
        assert!(!is_conflicting_type("love", "enemy"));
    }
}
