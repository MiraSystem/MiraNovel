use super::{ContinuityCategory, ContinuityContext, ContinuityIssue, ContinuitySeverity};
use crate::core::atlas::models::Relationship;
use crate::core::atlas::services::relationship_service::{duplicate_groups, is_conflicting_type};
use std::collections::BTreeMap;

fn character_name(context: &ContinuityContext<'_>, id: &str) -> String {
    context
        .characters
        .iter()
        .find(|character| character.id == id)
        .map(|character| character.name.clone())
        .unwrap_or_else(|| id.to_string())
}

/// Prüft Figurenreferenzen, Duplikate und unvereinbare Beziehungstypen.
pub fn check(context: &ContinuityContext<'_>) -> Vec<ContinuityIssue> {
    let mut issues = Vec::new();

    for relationship in context.relationships {
        for character_id in [
            &relationship.source_character_id,
            &relationship.target_character_id,
        ] {
            if !context.character_exists(character_id) {
                issues.push(
                    ContinuityIssue::new(
                        "relationship.missing_character",
                        ContinuityCategory::Relationships,
                        ContinuitySeverity::Error,
                        "Beziehung verweist auf unbekannte Figur",
                        format!(
                            "Die Beziehung „{}“ enthält die Figuren-ID {}, die im Atlas nicht existiert.",
                            relationship.relation_type, character_id
                        ),
                        "Beziehungen speichern ausschließlich Figuren-IDs. Für diese ID wurde weder ein Codex-Eintrag noch ein Binder-Knoten gefunden.",
                        vec![relationship.id.clone(), character_id.clone()],
                        relationship.scene_ids.clone(),
                    )
                    .with_suggestion(
                        "Figur anlegen, Beziehung korrigieren oder die Beziehung löschen.",
                    ),
                );
            }
        }

        if relationship.source_character_id == relationship.target_character_id {
            issues.push(
                ContinuityIssue::new(
                    "relationship.self_reference",
                    ContinuityCategory::Relationships,
                    ContinuitySeverity::Warning,
                    "Beziehung einer Figur zu sich selbst",
                    format!(
                        "„{}“ verweist als Ausgangs- und Zielfigur auf dieselbe ID {}.",
                        relationship.relation_type, relationship.source_character_id
                    ),
                    "Eine Beziehung zwischen einer Figur und sich selbst ist selten beabsichtigt und wird deshalb als Hinweis gemeldet. Der Datensatz bleibt unverändert.",
                    vec![relationship.id.clone(), relationship.source_character_id.clone()],
                    relationship.scene_ids.clone(),
                )
                .with_suggestion("Zielfigur ändern oder die Beziehung entfernen."),
            );
        }

        for scene_id in &relationship.scene_ids {
            if !context.scene_exists(scene_id) {
                issues.push(
                    ContinuityIssue::new(
                        "relationship.missing_scene",
                        ContinuityCategory::Relationships,
                        ContinuitySeverity::Error,
                        "Beziehung verweist auf unbekannte Szene",
                        format!(
                            "Die Beziehung „{}“ nennt die Szene {}, die nicht im Manuskript existiert.",
                            relationship.relation_type, scene_id
                        ),
                        "Beziehungen dürfen nur vorhandene Szenen referenzieren. Die ID wurde nicht gefunden und wird nicht automatisch ersetzt.",
                        vec![relationship.id.clone()],
                        vec![scene_id.clone()],
                    )
                    .with_suggestion("Szene zuordnen oder die Szenenreferenz entfernen."),
                );
            }
        }

        if let (Some(start), Some(end)) = (
            relationship
                .start_time
                .as_ref()
                .and_then(|time| time.absolute_minutes()),
            relationship
                .end_time
                .as_ref()
                .and_then(|time| time.absolute_minutes()),
        ) && end < start
        {
            issues.push(
                ContinuityIssue::new(
                    "relationship.end_before_start",
                    ContinuityCategory::Relationships,
                    ContinuitySeverity::Error,
                    "Beziehung endet vor ihrem Beginn",
                    format!(
                        "Die Beziehung „{}“ zwischen {} und {} endet vor ihrem Beginn.",
                        relationship.relation_type,
                        character_name(context, &relationship.source_character_id),
                        character_name(context, &relationship.target_character_id)
                    ),
                    format!(
                        "Beginn: {}. Ende: {}. Die Endzeit liegt {} Minuten vor der Startzeit.",
                        relationship
                            .start_time
                            .as_ref()
                            .map(|time| time.label.as_str())
                            .unwrap_or("unbekannt"),
                        relationship
                            .end_time
                            .as_ref()
                            .map(|time| time.label.as_str())
                            .unwrap_or("unbekannt"),
                        start - end
                    ),
                    vec![relationship.id.clone()],
                    relationship.scene_ids.clone(),
                )
                .with_suggestion("Beginn und Ende der Beziehung korrigieren."),
            );
        }
    }

    // Duplikate: gleiche Figuren, gleiche Richtung, gleicher normalisierter Typ.
    let mut groups = duplicate_groups(context.relationships);
    groups.sort_by(|a, b| {
        a.first()
            .map(|r| r.duplicate_key())
            .cmp(&b.first().map(|r| r.duplicate_key()))
    });
    for group in groups {
        let mut ids: Vec<String> = group
            .iter()
            .map(|relationship| relationship.id.clone())
            .collect();
        ids.sort();
        let first = group[0];
        let source = character_name(context, &first.source_character_id);
        let target = character_name(context, &first.target_character_id);
        issues.push(
            ContinuityIssue::new(
                "relationship.duplicate",
                ContinuityCategory::Relationships,
                ContinuitySeverity::Warning,
                "Doppelte Beziehung",
                format!(
                    "Zwischen {} und {} existiert die Beziehung „{}“ mehrfach.",
                    source, target, first.relation_type
                ),
                format!(
                    "Mehrere Datensätze besitzen denselben Duplikatschlüssel (Figuren, Richtung und normalisierter Typ): {}.",
                    ids.join(", ")
                ),
                ids,
                {
                    let mut scenes: Vec<String> = group
                        .iter()
                        .flat_map(|relationship| relationship.scene_ids.clone())
                        .collect();
                    scenes.sort();
                    scenes.dedup();
                    scenes
                },
            )
            .with_suggestion(
                "Doppelte Einträge zusammenführen; die IDs bleiben bis zur ausdrücklichen Entscheidung erhalten.",
            ),
        );
    }

    // Widersprüchliche Typen nur bei ausdrücklich unvereinbaren Paaren.
    let mut pairs: BTreeMap<String, Vec<&Relationship>> = BTreeMap::new();
    for relationship in context.relationships {
        let source = relationship.source_character_id.trim();
        let target = relationship.target_character_id.trim();
        let key = if relationship.directed {
            format!("{source}|{target}")
        } else {
            let (a, b) = if source <= target {
                (source, target)
            } else {
                (target, source)
            };
            format!("{a}|{b}|undirected")
        };
        pairs.entry(key).or_default().push(relationship);
    }

    for (_, group) in pairs {
        for (index, first) in group.iter().enumerate() {
            for second in group.iter().skip(index + 1) {
                if is_conflicting_type(&first.relation_type, &second.relation_type) {
                    let mut ids = vec![first.id.clone(), second.id.clone()];
                    ids.sort();
                    let mut scenes: Vec<String> = first
                        .scene_ids
                        .iter()
                        .chain(second.scene_ids.iter())
                        .cloned()
                        .collect();
                    scenes.sort();
                    scenes.dedup();
                    issues.push(
                        ContinuityIssue::new(
                            "relationship.conflicting_type",
                            ContinuityCategory::Relationships,
                            ContinuitySeverity::Warning,
                            "Widersprüchliche Beziehungstypen",
                            format!(
                                "Zwischen {} und {} sind gleichzeitig „{}“ und „{}“ gespeichert.",
                                character_name(context, &first.source_character_id),
                                character_name(context, &first.target_character_id),
                                first.relation_type,
                                second.relation_type
                            ),
                            "Die Typen „Freundschaft/Verbündet“ und „Feindschaft/Rivale“ schließen sich nach den definierten Regeln aus. Andere ambivalente Kombinationen werden bewusst nicht als Fehler gemeldet.",
                            ids,
                            scenes,
                        )
                        .with_suggestion(
                            "Einen der beiden Beziehungstypen ändern oder eine bewusste Ausnahme dokumentieren.",
                        ),
                    );
                }
            }
        }
    }

    issues
}
