use super::{ContinuityCategory, ContinuityContext, ContinuityIssue, ContinuitySeverity};
use crate::core::atlas::models::AtlasCharacter;
use std::collections::BTreeMap;

fn display_names_lower(character: &AtlasCharacter) -> Vec<String> {
    character
        .display_names()
        .into_iter()
        .map(|name| name.to_lowercase())
        .collect()
}

/// Prüft Figurenreferenzen, POV-Zuordnungen und mehrdeutige Namen.
pub fn check(context: &ContinuityContext<'_>) -> Vec<ContinuityIssue> {
    let mut issues = Vec::new();

    for scene in context.scenes {
        for character_id in scene.all_character_ids() {
            if !context.character_exists(&character_id) {
                issues.push(
                    ContinuityIssue::new(
                        "character.missing_reference",
                        ContinuityCategory::Characters,
                        ContinuitySeverity::Error,
                        "Szene verweist auf unbekannte Figur",
                        format!(
                            "Die Szene „{}“ enthält die Figuren-ID {}, die im zentralen Codex nicht existiert.",
                            scene.title, character_id
                        ),
                        "Szenen speichern ausschließlich Figuren-IDs. Für diese ID wurde weder ein Codex-Eintrag noch ein Binder-Knoten gefunden. Es wird keine Figur automatisch angelegt.",
                        vec![character_id.clone()],
                        vec![scene.id.clone()],
                    )
                    .with_suggestion(
                        "Figur im Figuren-Atlas anlegen oder die Zuordnung in der Szene entfernen.",
                    ),
                );
            }
        }

        let has_characters = !scene.character_ids.is_empty()
            || scene.pov_character_id.is_some()
            || scene.pov_name.is_some();

        if has_characters && scene.pov_character_id.is_none() && scene.pov_name.is_none() {
            issues.push(
                ContinuityIssue::new(
                    "character.missing_pov",
                    ContinuityCategory::Characters,
                    ContinuitySeverity::Info,
                    "Keine POV-Figur zugeordnet",
                    format!("Für die Szene „{}“ ist keine POV-Figur gespeichert.", scene.title),
                    "Die Szenenmetadaten enthalten Figuren, aber weder eine POV-ID noch eine ältere textliche POV-Angabe.",
                    Vec::new(),
                    vec![scene.id.clone()],
                )
                .with_suggestion("Im Inspector eine POV-Figur auswählen."),
            );
        }

        if scene.pov_character_id.is_none()
            && let Some(pov_name) = scene.pov_name.as_deref()
            && !pov_name.trim().is_empty()
        {
            let matching = context.characters.iter().find(|character| {
                display_names_lower(character)
                    .iter()
                    .any(|name| name == &pov_name.trim().to_lowercase())
            });

            issues.push(
                ContinuityIssue::new(
                    "character.pov_without_id",
                    ContinuityCategory::Characters,
                    ContinuitySeverity::Info,
                    "POV nur als Text gespeichert",
                    format!(
                        "Die Szene „{}“ speichert „{}“ nur als Text, nicht als Figuren-ID.",
                        scene.title, pov_name
                    ),
                    "Textliche POV-Angaben werden nicht als bestätigte Zuordnung behandelt, weil sie nicht eindeutig mit einer Figur verknüpft sind.",
                    matching
                        .map(|character| vec![character.id.clone()])
                        .unwrap_or_default(),
                    vec![scene.id.clone()],
                )
                .with_suggestion(
                    matching
                        .map(|character| {
                            format!(
                                "Im Inspector die Figur „{}“ als POV auswählen.",
                                character.name
                            )
                        })
                        .unwrap_or_else(|| {
                            "Eine passende Figur anlegen und im Inspector als POV auswählen."
                                .to_string()
                        }),
                ),
            );
        }

        if let (Some(pov_id), Some(stored_name)) =
            (scene.pov_character_id.as_deref(), scene.pov_name.as_deref())
            && let Some(character) = context
                .characters
                .iter()
                .find(|character| character.id == pov_id)
        {
            let names = display_names_lower(character);
            if !stored_name.trim().is_empty() && !names.contains(&stored_name.trim().to_lowercase())
            {
                issues.push(
                    ContinuityIssue::new(
                        "character.stale_pov_name",
                        ContinuityCategory::Characters,
                        ContinuitySeverity::Info,
                        "Veralteter POV-Name neben gültiger ID",
                        format!(
                            "Die Szene „{}“ verweist per ID auf „{}“, speichert textlich aber „{}“.",
                            scene.title, character.name, stored_name
                        ),
                        "Die Anzeige verwendet den aktuellen Namen aus dem Atlas. Die alte Textangabe bleibt als historischer Wert erhalten, ist aber nicht mehr maßgeblich.",
                        vec![character.id.clone()],
                        vec![scene.id.clone()],
                    )
                    .with_suggestion(
                        "Die textliche POV-Angabe kann im Inspector geleert werden; die ID bleibt unverändert.",
                    ),
                );
            }
        }

        for character_id in scene.all_character_ids() {
            if let Some(character) = context
                .characters
                .iter()
                .find(|character| character.id == character_id)
                && let Some(status) = character.fields.get("status")
            {
                let normalized = status.trim().to_lowercase();
                let is_dead = matches!(
                    normalized.as_str(),
                    "tot" | "dead" | "verstorben" | "gestorben"
                );
                if is_dead && !character.fields.contains_key("deathDate") {
                    issues.push(
                        ContinuityIssue::new(
                            "character.status_without_death_context",
                            ContinuityCategory::Characters,
                            ContinuitySeverity::Info,
                            "Status „tot“ ohne Zeitangabe",
                            format!(
                                "Die Figur „{}“ ist als tot markiert, besitzt aber kein Feld für den Todeszeitpunkt.",
                                character.name
                            ),
                            "Ohne explizite Zeitangabe kann der Atlas nicht prüfen, ob spätere Szenen zeitlich vor dem Tod liegen. Es wird bewusst kein Todesdatum erfunden.",
                            vec![character.id.clone()],
                            vec![scene.id.clone()],
                        )
                        .with_suggestion(
                            "Ein Feld „deathDate“ (z. B. 12.05.2026) im Figurenprofil ergänzen.",
                        ),
                    );
                }
            }
        }
    }

    for movement in context.movements {
        if !context.character_exists(&movement.character_id) {
            issues.push(
                ContinuityIssue::new(
                    "character.movement_missing_reference",
                    ContinuityCategory::Characters,
                    ContinuitySeverity::Error,
                    "Bewegung verweist auf unbekannte Figur",
                    format!(
                        "Eine Bewegung von/nach {} verwendet die Figuren-ID {}, die nicht existiert.",
                        movement.to_location_id, movement.character_id
                    ),
                    "Bewegungen speichern nur Referenzen. Die angegebene Figur konnte weder im Codex noch im Binder gefunden werden.",
                    vec![movement.character_id.clone()],
                    movement.scene_id.iter().cloned().collect(),
                )
                .with_suggestion("Figur anlegen oder die Bewegung korrigieren."),
            );
        }
    }

    // Mehrdeutige Namen: zwei verschiedene Figuren dürfen nicht denselben
    // kanonischen Namen oder Alias verwenden, weil Textvorschläge sonst
    // nicht eindeutig zuordenbar sind.
    let mut names: BTreeMap<String, Vec<String>> = BTreeMap::new();
    for character in context.characters {
        for name in character.display_names() {
            names
                .entry(name.to_lowercase())
                .or_default()
                .push(character.id.clone());
        }
    }

    for (name, mut ids) in names {
        ids.sort();
        ids.dedup();
        if ids.len() > 1 {
            let display = context
                .characters
                .iter()
                .find(|character| character.id == ids[0])
                .and_then(|character| {
                    character
                        .display_names()
                        .into_iter()
                        .find(|candidate| candidate.to_lowercase() == name)
                })
                .unwrap_or(name);
            issues.push(
                ContinuityIssue::new(
                    "character.ambiguous_name",
                    ContinuityCategory::Characters,
                    ContinuitySeverity::Warning,
                    "Mehrdeutiger Figurenname",
                    format!(
                        "Der Name „{}“ wird von mehreren Figuren verwendet ({}).",
                        display,
                        ids.join(", ")
                    ),
                    "Namen und Aliase werden für Suche, POV-Auswahl und regelbasierte Textvorschläge verwendet. Bei doppelten Namen ist keine eindeutige Zuordnung möglich.",
                    ids.clone(),
                    Vec::new(),
                )
                .with_suggestion(
                    "Aliase entfernen oder die Figuren eindeutig benennen; bestehende IDs bleiben erhalten.",
                ),
            );
        }
    }

    issues
}
