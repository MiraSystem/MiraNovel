use super::time_rules::resolve_scene_minutes;
use super::{ContinuityCategory, ContinuityContext, ContinuityIssue, ContinuitySeverity};
use crate::core::atlas::models::AtlasLocation;
use std::collections::{BTreeMap, HashMap, HashSet};

fn display_names_lower(location: &AtlasLocation) -> Vec<String> {
    location
        .display_names()
        .into_iter()
        .map(|name| name.to_lowercase())
        .collect()
}

fn primary_location_id(
    scene: &crate::core::atlas::services::scene_service::AtlasScene,
) -> Option<String> {
    scene
        .setting_location_id
        .clone()
        .or_else(|| scene.location_ids.first().cloned())
}

/// Prüft Ortsreferenzen, die Hierarchie und gleichzeitige Aufenthalte.
pub fn check(context: &ContinuityContext<'_>) -> Vec<ContinuityIssue> {
    let mut issues = Vec::new();

    for scene in context.scenes {
        for location_id in scene.all_location_ids() {
            if !context.location_exists(&location_id) {
                issues.push(
                    ContinuityIssue::new(
                        "location.missing_reference",
                        ContinuityCategory::Locations,
                        ContinuitySeverity::Error,
                        "Szene verweist auf unbekannten Ort",
                        format!(
                            "Die Szene „{}“ enthält die Orts-ID {}, die im zentralen Atlas nicht existiert.",
                            scene.title, location_id
                        ),
                        "Schauplätze werden ausschließlich über IDs referenziert. Für diese ID wurde kein Codex-Eintrag und kein Binder-Knoten unter dem Weltenbau gefunden.",
                        vec![location_id.clone()],
                        vec![scene.id.clone()],
                    )
                    .with_suggestion(
                        "Ort im Orts-Atlas anlegen oder die Schauplatzzuordnung entfernen.",
                    ),
                );
            }
        }

        if scene.all_location_ids().is_empty() {
            issues.push(
                ContinuityIssue::new(
                    "location.missing_setting",
                    ContinuityCategory::Locations,
                    ContinuitySeverity::Info,
                    "Kein Schauplatz zugeordnet",
                    format!("Für die Szene „{}“ ist kein Schauplatz gespeichert.", scene.title),
                    "Die Szenenmetadaten enthalten weder eine Schauplatz-ID noch eine zusätzliche Ortsreferenz. Unbekannte Orte werden nicht erfunden.",
                    Vec::new(),
                    vec![scene.id.clone()],
                )
                .with_suggestion("Im Inspector einen Schauplatz auswählen."),
            );
        }

        if scene.setting_location_id.is_none()
            && let Some(setting_name) = scene.setting_name.as_deref()
            && !setting_name.trim().is_empty()
        {
            let matching = context.locations.iter().find(|location| {
                display_names_lower(location)
                    .iter()
                    .any(|name| name == &setting_name.trim().to_lowercase())
            });

            issues.push(
                ContinuityIssue::new(
                    "location.setting_without_id",
                    ContinuityCategory::Locations,
                    ContinuitySeverity::Info,
                    "Schauplatz nur als Text gespeichert",
                    format!(
                        "Die Szene „{}“ speichert „{}“ nur als Text, nicht als Orts-ID.",
                        scene.title, setting_name
                    ),
                    "Textliche Schauplatzangaben werden nicht als bestätigte Zuordnung behandelt, weil sie nicht eindeutig mit einem Atlas-Ort verknüpft sind.",
                    matching
                        .map(|location| vec![location.id.clone()])
                        .unwrap_or_default(),
                    vec![scene.id.clone()],
                )
                .with_suggestion(
                    matching
                        .map(|location| {
                            format!(
                                "Im Inspector den Ort „{}“ als Schauplatz auswählen.",
                                location.name
                            )
                        })
                        .unwrap_or_else(|| {
                            "Einen passenden Ort anlegen und im Inspector auswählen.".to_string()
                        }),
                ),
            );
        }

        if let (Some(setting_id), Some(stored_name)) = (
            scene.setting_location_id.as_deref(),
            scene.setting_name.as_deref(),
        ) && let Some(location) = context
            .locations
            .iter()
            .find(|location| location.id == setting_id)
        {
            let names = display_names_lower(location);
            if !stored_name.trim().is_empty() && !names.contains(&stored_name.trim().to_lowercase())
            {
                issues.push(
                    ContinuityIssue::new(
                        "location.stale_setting_name",
                        ContinuityCategory::Locations,
                        ContinuitySeverity::Info,
                        "Veralteter Schauplatzname neben gültiger ID",
                        format!(
                            "Die Szene „{}“ verweist per ID auf „{}“, speichert textlich aber „{}“.",
                            scene.title, location.name, stored_name
                        ),
                        "Die Anzeige verwendet den aktuellen Namen aus dem Atlas. Die alte Textangabe bleibt als historischer Wert erhalten, ist aber nicht mehr maßgeblich.",
                        vec![location.id.clone()],
                        vec![scene.id.clone()],
                    )
                    .with_suggestion(
                        "Die textliche Schauplatzangabe kann geleert werden; die ID bleibt unverändert.",
                    ),
                );
            }
        }
    }

    // Ortshierarchie: unbekannte Eltern, Selbstreferenzen und Zyklen.
    for location in context.locations {
        if let Some(parent_id) = location.parent_location_id.as_deref() {
            if parent_id == location.id {
                issues.push(
                    ContinuityIssue::new(
                        "location.self_parent",
                        ContinuityCategory::Locations,
                        ContinuitySeverity::Error,
                        "Ort ist sein eigener Elternort",
                        format!("„{}“ verweist als Elternort auf sich selbst.", location.name),
                        "Die gespeicherte Eltern-ID entspricht der eigenen ID. Eine hierarchische Einordnung ist damit unmöglich.",
                        vec![location.id.clone()],
                        location.scene_ids.clone(),
                    )
                    .with_suggestion("Elternort korrigieren oder entfernen."),
                );
            } else if !context.location_exists(parent_id) {
                issues.push(
                    ContinuityIssue::new(
                        "location.missing_parent",
                        ContinuityCategory::Locations,
                        ContinuitySeverity::Error,
                        "Übergeordneter Ort fehlt",
                        format!(
                            "„{}“ verweist auf den Elternort {}, der nicht existiert.",
                            location.name, parent_id
                        ),
                        "Die Hierarchie wird aus dem Feld „parentLocationId“ gelesen. Die referenzierte ID ist im Atlas nicht vorhanden.",
                        vec![location.id.clone(), parent_id.to_string()],
                        location.scene_ids.clone(),
                    )
                    .with_suggestion(
                        "Elternort anlegen oder das Feld „parentLocationId“ korrigieren.",
                    ),
                );
            }
        }
    }

    // Zyklenerkennung in der Ortshierarchie.
    let mut reported: HashSet<Vec<String>> = HashSet::new();
    for location in context.locations {
        let mut path = Vec::new();
        let mut seen = HashSet::new();
        let mut current = Some(location.id.clone());
        while let Some(id) = current {
            if !seen.insert(id.clone()) {
                if let Some(position) = path.iter().position(|entry| entry == &id) {
                    let mut cycle = path[position..].to_vec();
                    cycle.sort();
                    cycle.dedup();
                    if !cycle.is_empty() && reported.insert(cycle.clone()) {
                        let names: Vec<String> = cycle
                            .iter()
                            .map(|cycle_id| {
                                context
                                    .locations
                                    .iter()
                                    .find(|candidate| &candidate.id == cycle_id)
                                    .map(|candidate| candidate.name.clone())
                                    .unwrap_or_else(|| cycle_id.clone())
                            })
                            .collect();
                        issues.push(
                            ContinuityIssue::new(
                                "location.hierarchy_cycle",
                                ContinuityCategory::Locations,
                                ContinuitySeverity::Error,
                                "Zyklische Ortshierarchie",
                                format!(
                                    "Die Orte {} sind gegenseitig übergeordnet.",
                                    names.join(", ")
                                ),
                                "Die Elternkette führt zurück zu einem bereits durchlaufenen Ort. Die Hierarchie kann dadurch nicht eindeutig dargestellt werden.",
                                cycle,
                                Vec::new(),
                            )
                            .with_suggestion(
                                "Eine der Elternbeziehungen entfernen, sodass eine Baumstruktur entsteht.",
                            ),
                        );
                    }
                }
                break;
            }
            path.push(id.clone());
            current = context
                .locations
                .iter()
                .find(|candidate| candidate.id == id)
                .and_then(|candidate| candidate.parent_location_id.clone());
        }
    }

    // Gleichzeitige Aufenthalte an unterschiedlichen Orten.
    #[allow(clippy::type_complexity)]
    let mut presence: BTreeMap<(String, i64), Vec<(String, Vec<String>)>> = BTreeMap::new();
    for scene in context.scenes {
        let Some(minutes) = resolve_scene_minutes(scene, context.scenes) else {
            continue;
        };
        let Some(location_id) = primary_location_id(scene) else {
            continue;
        };
        for character_id in scene.all_character_ids() {
            presence
                .entry((character_id, minutes))
                .or_default()
                .push((scene.id.clone(), vec![location_id.clone()]));
        }
    }

    for ((character_id, minutes), occurrences) in presence {
        let mut location_ids: Vec<String> = occurrences
            .iter()
            .flat_map(|(_, locations)| locations.iter().cloned())
            .collect();
        location_ids.sort();
        location_ids.dedup();
        if location_ids.len() < 2 {
            continue;
        }

        let scene_ids: Vec<String> = occurrences
            .iter()
            .map(|(scene_id, _)| scene_id.clone())
            .collect();
        let character_name = context
            .characters
            .iter()
            .find(|character| character.id == character_id)
            .map(|character| character.name.clone())
            .unwrap_or_else(|| character_id.clone());
        let location_names: Vec<String> = location_ids
            .iter()
            .map(|location_id| {
                context
                    .locations
                    .iter()
                    .find(|location| &location.id == location_id)
                    .map(|location| location.name.clone())
                    .unwrap_or_else(|| location_id.clone())
            })
            .collect();

        issues.push(
            ContinuityIssue::new(
                "location.conflicting_presence",
                ContinuityCategory::Locations,
                ContinuitySeverity::Warning,
                "Figur gleichzeitig an mehreren Orten",
                format!(
                    "„{}“ ist zur selben Handlungszeit an mehreren Orten verortet: {}.",
                    character_name,
                    location_names.join(", ")
                ),
                format!(
                    "Mehrere Szenen besitzen dieselbe vollständig aufgelöste Zeit (Minute {}) und ordnen dieselbe Figur unterschiedlichen Schauplätzen zu: {}.",
                    minutes,
                    scene_ids.join(", ")
                ),
                {
                    let mut ids = vec![character_id];
                    ids.extend(location_ids.clone());
                    ids
                },
                scene_ids,
            )
            .with_suggestion(
                "Zeitangaben oder Schauplätze prüfen; parallele Handlungsstränge können bewusst so erzählt werden.",
            ),
        );
    }

    // Bewegungen: unbekannte Orte und Ortswechsel ohne Zielwechsel.
    for movement in context.movements {
        if !context.location_exists(&movement.to_location_id) {
            issues.push(
                ContinuityIssue::new(
                    "location.movement_missing_target",
                    ContinuityCategory::Locations,
                    ContinuitySeverity::Error,
                    "Bewegungsziel existiert nicht",
                    format!(
                        "Eine Bewegung verwendet den Zielort {}, der nicht im Atlas existiert.",
                        movement.to_location_id
                    ),
                    "Bewegungen speichern ausschließlich Orts-IDs. Für den Zielort wurde kein Eintrag gefunden.",
                    vec![movement.to_location_id.clone()],
                    movement.scene_id.iter().cloned().collect(),
                )
                .with_suggestion("Zielort anlegen oder die Bewegung korrigieren."),
            );
        }

        if let Some(from_id) = movement.from_location_id.as_deref() {
            if !context.location_exists(from_id) {
                issues.push(
                    ContinuityIssue::new(
                        "location.movement_missing_origin",
                        ContinuityCategory::Locations,
                        ContinuitySeverity::Error,
                        "Bewegungsausgangsort existiert nicht",
                        format!(
                            "Eine Bewegung verwendet den Ausgangsort {}, der nicht im Atlas existiert.",
                            from_id
                        ),
                        "Bewegungen speichern ausschließlich Orts-IDs. Für den Ausgangsort wurde kein Eintrag gefunden.",
                        vec![from_id.to_string()],
                        movement.scene_id.iter().cloned().collect(),
                    )
                    .with_suggestion("Ausgangsort anlegen oder die Bewegung korrigieren."),
                );
            } else if from_id == movement.to_location_id {
                issues.push(
                    ContinuityIssue::new(
                        "location.redundant_movement",
                        ContinuityCategory::Locations,
                        ContinuitySeverity::Info,
                        "Ortswechsel ohne Zielwechsel",
                        format!(
                            "Eine Bewegung startet und endet am selben Ort {}.",
                            movement.to_location_id
                        ),
                        "Ausgangs- und Zielort sind identisch. Das kann ein bewusster Aufenthalt sein, ist aber kein tatsächlicher Ortswechsel.",
                        vec![from_id.to_string()],
                        movement.scene_id.iter().cloned().collect(),
                    )
                    .with_suggestion(
                        "Zielort ändern oder die Bewegung als Aufenthalt/Notiz erfassen.",
                    ),
                );
            }
        }
    }

    issues
}

/// Gruppiert Bewegungen je Figur für die Timeline-Darstellung.
pub fn movements_by_character(
    movements: &[crate::core::atlas::models::Movement],
) -> HashMap<String, Vec<&crate::core::atlas::models::Movement>> {
    let mut map: HashMap<String, Vec<&crate::core::atlas::models::Movement>> = HashMap::new();
    for movement in movements {
        map.entry(movement.character_id.clone())
            .or_default()
            .push(movement);
    }
    map
}
