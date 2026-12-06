use chrono::{NaiveDate, NaiveDateTime, NaiveTime};
use serde::{Deserialize, Serialize};

/// Art einer Zeitangabe im Atlas.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub enum StoryTimeKind {
    /// Vollständig bekanntes Datum bzw. Datum + Uhrzeit.
    Absolute,
    /// Relative Tagesangabe, z. B. „Tag 3“.
    Day,
    /// Relativ zu einer Szene, z. B. „zwei Stunden nach Szene 5“.
    Relative,
    /// Freitext, der nicht maschinell aufgelöst werden kann.
    Text,
    /// Unbekannter Zeitpunkt. Es werden keine Datumswerte erfunden.
    #[default]
    Unknown,
}

/// Zentrale Zeitangabe für Ereignisse, Bewegungen und Szenen.
///
/// Fehlende Bestandteile bleiben `None`. Unbekannte Zeitangaben werden
/// ausdrücklich als `Unknown` behandelt und nicht geschätzt.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Default)]
#[serde(rename_all = "camelCase")]
pub struct StoryTime {
    #[serde(default)]
    pub kind: StoryTimeKind,

    /// Normalisierte absolute Zeit (ohne erfundene Zeitzone).
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub iso: Option<String>,

    /// Fortlaufender Erzähltag (1-basiert oder projektdefiniert).
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub day: Option<i64>,

    /// Szene, auf die sich eine relative Angabe bezieht.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub anchor_scene_id: Option<String>,

    /// Versatz in Minuten relativ zum Anker (negativ = davor).
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub offset_minutes: Option<i64>,

    /// Originaltext des Autors (bleibt immer erhalten).
    #[serde(default, skip_serializing_if = "String::is_empty")]
    pub label: String,
}

impl StoryTime {
    pub fn unknown() -> Self {
        Self::default()
    }

    pub fn absolute(value: impl Into<String>) -> Self {
        Self {
            kind: StoryTimeKind::Absolute,
            iso: Some(value.into()),
            ..Default::default()
        }
    }

    pub fn day(value: i64) -> Self {
        Self {
            kind: StoryTimeKind::Day,
            day: Some(value),
            ..Default::default()
        }
    }

    pub fn relative(anchor_scene_id: Option<String>, offset_minutes: i64, label: String) -> Self {
        Self {
            kind: StoryTimeKind::Relative,
            anchor_scene_id,
            offset_minutes: Some(offset_minutes),
            label,
            ..Default::default()
        }
    }

    pub fn text(value: impl Into<String>) -> Self {
        Self {
            kind: StoryTimeKind::Text,
            label: value.into(),
            ..Default::default()
        }
    }

    pub fn is_unknown(&self) -> bool {
        self.kind == StoryTimeKind::Unknown
            || (self.kind == StoryTimeKind::Text && self.label.trim().is_empty())
    }

    /// Liefert eine absolute Minutenzahl, sofern die Zeit vollständig bekannt ist.
    pub fn absolute_minutes(&self) -> Option<i64> {
        match self.kind {
            StoryTimeKind::Absolute => self
                .iso
                .as_deref()
                .and_then(parse_absolute_naive)
                .map(|dt| dt.and_utc().timestamp().div_euclid(60)),
            StoryTimeKind::Day => self.day.map(|day| day.saturating_mul(24 * 60)),
            _ => None,
        }
    }

    /// Erzeugt eine Zeitangabe aus den Szenenfeldern `storyDate` und `storyTime`.
    pub fn from_scene(date: Option<&str>, time: Option<&str>) -> Self {
        let date = date.map(str::trim).filter(|v| !v.is_empty());
        let time = time.map(str::trim).filter(|v| !v.is_empty());

        let raw_label = match (date, time) {
            (Some(d), Some(t)) => format!("{} {}", d, t),
            (Some(d), None) => d.to_string(),
            (None, Some(t)) => t.to_string(),
            (None, None) => String::new(),
        };

        if raw_label.is_empty() {
            return Self::unknown();
        }

        if let Some(parsed) = parse_absolute_naive(&raw_label) {
            return Self {
                kind: StoryTimeKind::Absolute,
                iso: Some(parsed.format("%Y-%m-%dT%H:%M:%S").to_string()),
                label: raw_label,
                ..Default::default()
            };
        }

        if let Some(day) = parse_day(&raw_label) {
            return Self {
                kind: StoryTimeKind::Day,
                day: Some(day),
                label: raw_label,
                ..Default::default()
            };
        }

        if let Some(offset) = parse_relative_offset(&raw_label) {
            return Self {
                kind: StoryTimeKind::Relative,
                offset_minutes: Some(offset),
                label: raw_label,
                ..Default::default()
            };
        }

        Self {
            kind: StoryTimeKind::Text,
            label: raw_label,
            ..Default::default()
        }
    }
}

fn parse_date_only(value: &str) -> Option<NaiveDate> {
    const DATE_FORMATS: &[&str] = &["%Y-%m-%d", "%d.%m.%Y", "%d/%m/%Y", "%Y/%m/%d"];
    for format in DATE_FORMATS {
        if let Ok(date) = NaiveDate::parse_from_str(value, format) {
            return Some(date);
        }
    }
    None
}

fn parse_time_only(value: &str) -> Option<NaiveTime> {
    const TIME_FORMATS: &[&str] = &["%H:%M:%S", "%H:%M", "%H.%M"];
    for format in TIME_FORMATS {
        if let Ok(time) = NaiveTime::parse_from_str(value, format) {
            return Some(time);
        }
    }
    None
}

/// Parst `YYYY-MM-DD`, `DD.MM.YYYY`, optional mit Uhrzeit.
pub fn parse_absolute_naive(value: &str) -> Option<NaiveDateTime> {
    let trimmed = value.trim();
    if trimmed.is_empty() {
        return None;
    }

    const DATETIME_FORMATS: &[&str] = &[
        "%Y-%m-%dT%H:%M:%S",
        "%Y-%m-%dT%H:%M",
        "%Y-%m-%d %H:%M:%S",
        "%Y-%m-%d %H:%M",
        "%d.%m.%Y %H:%M:%S",
        "%d.%m.%Y %H:%M",
        "%d.%m.%Y, %H:%M",
    ];

    for format in DATETIME_FORMATS {
        if let Ok(dt) = NaiveDateTime::parse_from_str(trimmed, format) {
            return Some(dt);
        }
    }

    // Datum und Uhrzeit getrennt parsen (auch mit Trennzeichen wie "um").
    let normalized = trimmed.replace(',', " ");
    let mut parts = normalized.split_whitespace();
    if let (Some(date_part), Some(time_part)) = (parts.next(), parts.next())
        && let (Some(date), Some(time)) = (parse_date_only(date_part), parse_time_only(time_part))
    {
        return Some(NaiveDateTime::new(date, time));
    }

    parse_date_only(trimmed).map(|date| NaiveDateTime::new(date, NaiveTime::MIN))
}

/// Parst Tagesangaben wie „Tag 3“, „Day 3“ oder „3. Tag“.
pub fn parse_day(value: &str) -> Option<i64> {
    let lower = value.trim().to_lowercase();
    let digits: String = lower
        .chars()
        .skip_while(|c| !c.is_ascii_digit())
        .take_while(|c| c.is_ascii_digit() || *c == '.')
        .take_while(|c| *c != '.')
        .collect();

    if digits.is_empty() {
        return None;
    }

    let has_day_marker = lower.contains("tag")
        || lower.contains("day")
        || lower.contains("nacht")
        || lower.contains("night");
    if !has_day_marker {
        return None;
    }

    digits.parse::<i64>().ok()
}

/// Parst explizite relative Angaben wie `+90min`, `-2h`, `+3d`.
pub fn parse_relative_offset(value: &str) -> Option<i64> {
    let lower = value.trim().to_lowercase();
    let sign = if lower.contains("vor") || lower.contains("before") || lower.starts_with('-') {
        -1
    } else {
        1
    };

    let number: String = lower
        .chars()
        .skip_while(|c| !c.is_ascii_digit())
        .take_while(|c| c.is_ascii_digit())
        .collect();
    let amount = number.parse::<i64>().ok()?;

    let multiplier = if lower.contains("minute") || lower.contains("min") {
        1
    } else if lower.contains("stunde")
        || lower.contains("hour")
        || lower.contains("std")
        || lower.contains('h')
    {
        60
    } else if lower.contains("tag") || lower.contains("day") || lower.contains('d') {
        24 * 60
    } else if lower.contains("woche") || lower.contains("week") || lower.contains('w') {
        7 * 24 * 60
    } else if lower.contains("monat") || lower.contains("month") {
        30 * 24 * 60
    } else if lower.contains("jahr") || lower.contains("year") || lower.contains('y') {
        365 * 24 * 60
    } else {
        return None;
    };

    Some(sign * amount * multiplier)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_german_and_iso_dates() {
        assert!(parse_absolute_naive("12.05.2026 14:00").is_some());
        assert!(parse_absolute_naive("2026-05-12T14:00:00").is_some());
        assert!(parse_absolute_naive("2026-05-12").is_some());
        assert!(parse_absolute_naive("kein Datum").is_none());
    }

    #[test]
    fn parses_day_and_relative_offsets() {
        assert_eq!(parse_day("Tag 3"), Some(3));
        assert_eq!(parse_day("Day 12"), Some(12));
        assert_eq!(parse_relative_offset("+90min"), Some(90));
        assert_eq!(parse_relative_offset("-2h"), Some(-120));
        assert_eq!(parse_relative_offset("+3d"), Some(4320));
    }

    #[test]
    fn scene_time_never_invents_values() {
        let unknown = StoryTime::from_scene(None, None);
        assert!(unknown.is_unknown());
        assert!(unknown.absolute_minutes().is_none());

        let text = StoryTime::from_scene(Some("am folgenden Morgen"), None);
        assert_eq!(text.kind, StoryTimeKind::Text);
        assert_eq!(text.label, "am folgenden Morgen");
    }
}
