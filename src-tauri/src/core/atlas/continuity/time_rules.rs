use super::{ContinuityCategory, ContinuityContext, ContinuityIssue, ContinuitySeverity};
use crate::core::atlas::models::{StoryTime, StoryTimeKind};
use crate::core::atlas::services::scene_service::AtlasScene;
use std::collections::{BTreeMap, HashSet};

/// Löst eine Zeitangabe auf, wenn sie ohne Vermutungen berechenbar ist.
///
/// Relative Angaben werden nur über eine ausdrücklich referenzierte Szene
/// aufgelöst. Fehlt der Anker oder entsteht ein Zyklus, bleibt das Ergebnis
/// `None`; es wird kein Ersatzdatum erfunden.
pub fn resolve_minutes(
    time: &StoryTime,
    scenes: &[AtlasScene],
    visited: &mut HashSet<String>,
) -> Option<i64> {
    match time.kind {
        StoryTimeKind::Absolute | StoryTimeKind::Day => time.absolute_minutes(),
        StoryTimeKind::Relative => {
            let anchor_id = time.anchor_scene_id.as_deref()?;
            let anchor = scenes.iter().find(|scene| scene.id == anchor_id)?;
            if !visited.insert(anchor.id.clone()) {
                return None;
            }
            let base = resolve_minutes(&anchor.time, scenes, visited)?;
            Some(base + time.offset_minutes?)
        }
        StoryTimeKind::Text | StoryTimeKind::Unknown => None,
    }
}

pub fn resolve_scene_minutes(scene: &AtlasScene, scenes: &[AtlasScene]) -> Option<i64> {
    resolve_minutes(&scene.time, scenes, &mut HashSet::new())
}

fn event_name(context: &ContinuityContext<'_>, id: &str) -> String {
    context
        .events
        .iter()
        .find(|event| event.id == id)
        .map(|event| event.name.clone())
        .unwrap_or_else(|| id.to_string())
}

/// Findet Zyklen in den ausdrücklich definierten Ereignis-Vorgängern.
fn cyclic_event_groups(context: &ContinuityContext<'_>) -> Vec<Vec<String>> {
    fn visit(
        id: &str,
        context: &ContinuityContext<'_>,
        state: &mut BTreeMap<String, u8>,
        stack: &mut Vec<String>,
        cycles: &mut Vec<Vec<String>>,
    ) {
        match state.get(id).copied().unwrap_or(0) {
            2 => return,
            1 => {
                if let Some(position) = stack.iter().position(|current| current == id) {
                    let mut cycle: Vec<String> = stack[position..].to_vec();
                    cycle.sort();
                    cycle.dedup();
                    if !cycle.is_empty() && !cycles.contains(&cycle) {
                        cycles.push(cycle);
                    }
                }
                return;
            }
            _ => {}
        }

        state.insert(id.to_string(), 1);
        stack.push(id.to_string());

        if let Some(event) = context.events.iter().find(|event| event.id == id) {
            for predecessor in &event.previous_event_ids {
                if context.event_exists(predecessor) {
                    visit(predecessor, context, state, stack, cycles);
                }
            }
        }

        stack.pop();
        state.insert(id.to_string(), 2);
    }

    let mut state = BTreeMap::new();
    let mut stack = Vec::new();
    let mut cycles = Vec::new();
    let mut ids: Vec<String> = context
        .events
        .iter()
        .map(|event| event.id.clone())
        .collect();
    ids.sort();

    for id in ids {
        visit(&id, context, &mut state, &mut stack, &mut cycles);
    }

    cycles.sort();
    cycles
}

/// Prüft Ereignisabhängigkeiten, Reisedauern und relative Zeitangaben.
pub fn check(context: &ContinuityContext<'_>) -> Vec<ContinuityIssue> {
    let mut issues = Vec::new();

    for event in context.events {
        for predecessor_id in &event.previous_event_ids {
            if !context.event_exists(predecessor_id) {
                issues.push(
                    ContinuityIssue::new(
                        "time.missing_event_predecessor",
                        ContinuityCategory::Time,
                        ContinuitySeverity::Error,
                        "Ereignis verweist auf unbekannten Vorgänger",
                        format!(
                            "Das Ereignis „{}“ nennt den Vorgänger {}, der nicht im Atlas existiert.",
                            event.name, predecessor_id
                        ),
                        "Vorgänger werden ausschließlich über Ereignis-IDs gespeichert. Für diese ID wurde kein Ereignis gefunden.",
                        vec![event.id.clone(), predecessor_id.clone()],
                        event.scene_ids.clone(),
                    )
                    .with_suggestion(
                        "Vorgänger-ID korrigieren oder das fehlende Ereignis anlegen.",
                    ),
                );
                continue;
            }

            let predecessor = context
                .events
                .iter()
                .find(|candidate| &candidate.id == predecessor_id)
                .expect("predecessor existence checked above");
            let event_minutes = resolve_minutes(&event.time, context.scenes, &mut HashSet::new());
            let predecessor_minutes =
                resolve_minutes(&predecessor.time, context.scenes, &mut HashSet::new());

            if let (Some(event_minutes), Some(predecessor_minutes)) =
                (event_minutes, predecessor_minutes)
                && event_minutes < predecessor_minutes
            {
                issues.push(
                    ContinuityIssue::new(
                        "time.event_before_predecessor",
                        ContinuityCategory::Time,
                        ContinuitySeverity::Warning,
                        "Ereignis liegt vor seinem Vorgänger",
                        format!(
                            "„{}“ ist zeitlich vor dem ausdrücklich definierten Vorgänger „{}“ eingeordnet.",
                            event.name, predecessor.name
                        ),
                        format!(
                            "Beide Zeitangaben sind vollständig auflösbar: Vorgänger = {}, Ereignis = {}. Die Differenz beträgt {} Minuten.",
                            predecessor.time.label,
                            event.time.label,
                            predecessor_minutes - event_minutes
                        ),
                        vec![event.id.clone(), predecessor.id.clone()],
                        event.scene_ids.clone(),
                    )
                    .with_suggestion(
                        "Zeitangaben oder die Reihenfolge der Ereignisse prüfen.",
                    ),
                );
            }
        }
    }

    for cycle in cyclic_event_groups(context) {
        let names: Vec<String> = cycle.iter().map(|id| event_name(context, id)).collect();
        issues.push(
            ContinuityIssue::new(
                "time.cyclic_event_dependency",
                ContinuityCategory::Time,
                ContinuitySeverity::Error,
                "Zyklische Ereignisabhängigkeit",
                format!(
                    "Die Ereignisse {} verweisen in einem Kreis aufeinander.",
                    names.join(", ")
                ),
                "Die Vorgängerkette führt zurück zu einem bereits durchlaufenen Ereignis. Eine eindeutige zeitliche Reihenfolge ist damit nicht möglich.",
                cycle,
                Vec::new(),
            )
            .with_suggestion(
                "Einen der ausdrücklich gesetzten Vorgänger entfernen, sodass eine lineare Reihenfolge entsteht.",
            ),
        );
    }

    for movement in context.movements {
        if let Some(scene_id) = movement.scene_id.as_deref()
            && !context.scene_exists(scene_id)
        {
            issues.push(
                ContinuityIssue::new(
                    "time.movement_missing_scene",
                    ContinuityCategory::Time,
                    ContinuitySeverity::Error,
                    "Bewegung verweist auf unbekannte Szene",
                    format!(
                        "Die Bewegung von {} nach {} referenziert die Szene {}, die nicht im Manuskript existiert.",
                        movement
                            .from_location_id
                            .as_deref()
                            .unwrap_or("unbekannt"),
                        movement.to_location_id,
                        scene_id
                    ),
                    "Bewegungen dürfen nur Szenen referenzieren, die aktuell im Manuskript vorhanden sind. Die ID wurde nicht gefunden und wird nicht automatisch ersetzt.",
                    vec![movement.character_id.clone()],
                    vec![scene_id.to_string()],
                )
                .with_suggestion("Bewegung einer vorhandenen Szene zuordnen oder die Szene anlegen."),
            );
        }

        if let Some(duration) = movement.duration_minutes()
            && duration < 0
        {
            issues.push(
                ContinuityIssue::new(
                    "time.negative_travel_duration",
                    ContinuityCategory::Time,
                    ContinuitySeverity::Error,
                    "Negative Reisedauer",
                    format!(
                        "Die Bewegung von {} nach {} endet vor ihrem Start.",
                        movement.from_location_id.as_deref().unwrap_or("unbekannt"),
                        movement.to_location_id
                    ),
                    format!(
                        "Start: {}, Ankunft: {}. Die berechnete Dauer beträgt {} Minuten.",
                        movement.start_time.label,
                        movement
                            .arrival_time
                            .as_ref()
                            .map(|time| time.label.as_str())
                            .unwrap_or("unbekannt"),
                        duration
                    ),
                    vec![movement.character_id.clone()],
                    movement.scene_id.iter().cloned().collect(),
                )
                .with_suggestion("Start- und Ankunftszeit der Bewegung korrigieren."),
            );
        }
    }

    // Relative Zeitangaben müssen einen existierenden Anker besitzen.
    let check_relative = |time: &StoryTime,
                          entity_ids: &[String],
                          scene_ids: &[String],
                          context: &ContinuityContext<'_>,
                          issues: &mut Vec<ContinuityIssue>| {
        if time.kind != StoryTimeKind::Relative {
            return;
        }

        match time.anchor_scene_id.as_deref() {
            Some(anchor_id) if context.scene_exists(anchor_id) => {}
            Some(anchor_id) => issues.push(
                ContinuityIssue::new(
                    "time.invalid_relative_anchor",
                    ContinuityCategory::Time,
                    ContinuitySeverity::Error,
                    "Relative Zeit verweist auf unbekannte Szene",
                    format!(
                        "Die Zeitangabe „{}“ bezieht sich auf die Szene {}, die nicht existiert.",
                        time.label, anchor_id
                    ),
                    "Relative Zeitangaben werden ausschließlich über die ausdrücklich gespeicherte Anker-Szene aufgelöst. Eine fehlende Szene wird nicht durch eine Vermutung ersetzt.",
                    entity_ids.to_vec(),
                    scene_ids.to_vec(),
                )
                .with_suggestion(
                    "Anker-Szene korrigieren oder die Zeitangabe als Text/absolut speichern.",
                ),
            ),
            None => issues.push(
                ContinuityIssue::new(
                    "time.missing_relative_anchor",
                    ContinuityCategory::Time,
                    ContinuitySeverity::Warning,
                    "Relative Zeit ohne Anker",
                    format!(
                        "Die relative Zeitangabe „{}“ besitzt keine Anker-Szene.",
                        time.label
                    ),
                    "Ohne Anker kann der Zeitpunkt nicht deterministisch berechnet werden. Es wird bewusst kein Zeitpunkt geschätzt.",
                    entity_ids.to_vec(),
                    scene_ids.to_vec(),
                )
                .with_suggestion("Eine Anker-Szene auswählen."),
            ),
        }
    };

    for scene in context.scenes {
        check_relative(
            &scene.time,
            std::slice::from_ref(&scene.id),
            std::slice::from_ref(&scene.id),
            context,
            &mut issues,
        );
    }
    for event in context.events {
        check_relative(
            &event.time,
            std::slice::from_ref(&event.id),
            &event.scene_ids,
            context,
            &mut issues,
        );
    }
    for movement in context.movements {
        check_relative(
            &movement.start_time,
            std::slice::from_ref(&movement.character_id),
            &movement.scene_id.iter().cloned().collect::<Vec<_>>(),
            context,
            &mut issues,
        );
        if let Some(arrival) = &movement.arrival_time {
            check_relative(
                arrival,
                std::slice::from_ref(&movement.character_id),
                &movement.scene_id.iter().cloned().collect::<Vec<_>>(),
                context,
                &mut issues,
            );
        }
    }

    // Dokumentreihenfolge gegen aufgelöste Handlungszeit prüfen.
    let mut previous: Option<(&AtlasScene, i64)> = None;
    for scene in context.scenes {
        let minutes = resolve_scene_minutes(scene, context.scenes);
        if let (Some((previous_scene, previous_minutes)), Some(minutes)) = (previous, minutes)
            && minutes < previous_minutes
        {
            issues.push(
                ContinuityIssue::new(
                    "time.scene_order_conflict",
                    ContinuityCategory::Time,
                    ContinuitySeverity::Warning,
                    "Szenenreihenfolge widerspricht der Handlungszeit",
                    format!(
                        "„{}“ steht nach „{}“, spielt laut Zeitangabe aber früher.",
                        scene.title, previous_scene.title
                    ),
                    format!(
                        "Binder-Reihenfolge: „{}“ vor „{}“. Aufgelöste Zeit: {} liegt vor {}. Rückblenden können beabsichtigt sein; der Atlas meldet nur den Widerspruch.",
                        previous_scene.title,
                        scene.title,
                        scene.time.label,
                        previous_scene.time.label
                    ),
                    vec![previous_scene.id.clone(), scene.id.clone()],
                    vec![previous_scene.id.clone(), scene.id.clone()],
                )
                .with_suggestion(
                    "Zeitangaben prüfen oder die Szene bewusst als Rückblende kennzeichnen.",
                ),
            );
        }
        if let Some(minutes) = minutes {
            previous = Some((scene, minutes));
        }
    }

    issues
}
