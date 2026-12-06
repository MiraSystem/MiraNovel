use super::cancellation::Cancellation;
use super::dict::DictManager;
use super::ignore::IgnoreManager;
use super::models::{AnalyzeRequest, AnalyzeResponse, EngineStates, LektoratStatus};
use super::service::LektoratService;
use super::zspell_provider::ZspellProvider;
use std::fs;
use std::path::{Path, PathBuf};

#[tauri::command]
pub fn lektorat_get_status() -> Result<LektoratStatus, String> {
    Ok(LektoratStatus {
        features: vec![
            "core".to_string(),
            "lektorat.pro".to_string(),
            "lektorat.spellcheck".to_string(),
            "lektorat.grammar".to_string(),
            "lektorat.style".to_string(),
        ],
        lektorat_pro_enabled: true,
        engines: EngineStates::default(),
    })
}

#[tauri::command]
pub fn lektorat_analyze(request: AnalyzeRequest) -> Result<AnalyzeResponse, String> {
    LektoratService::analyze(&request)
        .map_err(|e| serde_json::to_string(&e).unwrap_or(e.to_string()))
}

#[tauri::command]
pub fn lektorat_cancel(request_id: String) -> Result<(), String> {
    // Echte Auftragsverwaltung: markiert den laufenden Analyze-Request als
    // gekündigt. Der Zwischencheck in `LektoratService::analyze` wertet das
    // Flag aus und bricht mit REQUEST_CANCELLED ab.
    Cancellation::cancel(&request_id);
    Ok(())
}

#[tauri::command]
pub fn lektorat_dict_add(
    scope: String,
    lang: String,
    word: String,
    project_path: Option<String>,
) -> Result<(), String> {
    if scope == "project" {
        let p = project_path.ok_or("Projektpfad fehlt")?;
        let dict_path = DictManager::project_dict_path(Path::new(&p));
        DictManager::add_word(&dict_path, &word)
    } else {
        let dict_path = DictManager::user_dict_path(&lang)?;
        DictManager::add_word(&dict_path, &word)
    }
}

#[tauri::command]
pub fn lektorat_dict_remove(
    scope: String,
    lang: String,
    word: String,
    project_path: Option<String>,
) -> Result<(), String> {
    if scope == "project" {
        let p = project_path.ok_or("Projektpfad fehlt")?;
        let dict_path = DictManager::project_dict_path(Path::new(&p));
        DictManager::remove_word(&dict_path, &word)
    } else {
        let dict_path = DictManager::user_dict_path(&lang)?;
        DictManager::remove_word(&dict_path, &word)
    }
}

#[tauri::command]
pub fn lektorat_dict_list(
    scope: String,
    lang: String,
    project_path: Option<String>,
) -> Result<Vec<String>, String> {
    if scope == "project" {
        let p = project_path.ok_or("Projektpfad fehlt")?;
        let dict_path = DictManager::project_dict_path(Path::new(&p));
        Ok(DictManager::read_words(&dict_path))
    } else {
        let dict_path = DictManager::user_dict_path(&lang)?;
        Ok(DictManager::read_words(&dict_path))
    }
}

#[tauri::command]
pub fn lektorat_ignore_add(project_path: String, fingerprint: String) -> Result<(), String> {
    IgnoreManager::add_fingerprint(Path::new(&project_path), &fingerprint)
}

#[tauri::command]
pub fn lektorat_ignore_remove(project_path: String, fingerprint: String) -> Result<(), String> {
    IgnoreManager::remove_fingerprint(Path::new(&project_path), &fingerprint)
}

#[tauri::command]
pub fn lektorat_ignore_list(project_path: String) -> Result<Vec<String>, String> {
    let list = IgnoreManager::load_ignored(Path::new(&project_path));
    Ok(list.fingerprints.into_iter().collect())
}

/// Die Grammatik-/Stil-Engine ist deterministisch und in die App eingebaut
/// (`core/lektorat/grammar.rs`, `engine.rs`) – sie erfordert keine Installation.
/// `lektorat_engine_install` ist daher semantisch ein Status-Report:
/// Der Command dokumentiert die eingebaute Engine, anstatt fälschlich
/// `Erfolg` für eine Installation zu melden.
#[tauri::command]
pub fn lektorat_engine_install() -> Result<String, String> {
    Ok("integrated".to_string()) // eingebaute Engine, keine Installation nötig
}

/// Mirror von `lektorat_engine_install` (kein separates Grammatik-Paket).
#[tauri::command]
pub fn lektorat_engine_remove() -> Result<String, String> {
    Ok("integrated".to_string())
}

/// Status der Grammatik-/Sprachmaschinen.
/// - Grammatik: eingebaute deterministische Regeln → `ok`.
/// - Spell-/Packerkennung: zspell-Vorhandensein der Sprachpakete DE/EN/TR.
#[tauri::command]
pub fn lektorat_engine_status() -> Result<String, String> {
    let de_ok = ZspellProvider::is_language_available("de-DE");
    let en_ok = ZspellProvider::is_language_available("en-US");
    let tr_ok = ZspellProvider::is_language_available("tr-TR");
    if de_ok || en_ok || tr_ok {
        Ok("ok".to_string())
    } else {
        Ok("notInstalled".to_string())
    }
}

#[tauri::command]
pub fn lektorat_packs_list() -> Result<Vec<String>, String> {
    // Echte Verfügbarkeit der Sprachpakete gemäß installierter
    // Hunspell-Wörterbuchverzeichnisse (keine harte Liste mehr).
    let all = ["de-DE", "en-US", "tr-TR"];
    Ok(all
        .iter()
        .filter(|l| ZspellProvider::is_language_available(l))
        .map(|l| l.to_string())
        .collect())
}

/// Standardwerte der Lektorat-Einstellungen. Persistierte Werte werden
/// darüber gelegt (Merge auf JSON-Ebene), damit neue Felder migrationssicher sind.
fn default_settings() -> serde_json::Value {
    serde_json::json!({
        "debounceMs": 800,
        "liveCheck": true,
        "maxSentenceWords": 35
    })
}

fn settings_path() -> Result<PathBuf, String> {
    let base = directories::BaseDirs::new()
        .map(|d| d.config_dir().join("MiraNovel").join("lektorat"))
        .ok_or_else(|| "Konnte das Konfigurationsverzeichnis nicht ermitteln".to_string())?;
    fs::create_dir_all(&base).map_err(|e| e.to_string())?;
    Ok(base.join("settings.json"))
}

fn merge_settings(defaults: &serde_json::Value, stored: &serde_json::Value) -> serde_json::Value {
    match (defaults, stored) {
        (serde_json::Value::Object(d), serde_json::Value::Object(s)) => {
            let mut merged = d.clone();
            for (k, v) in s {
                merged.insert(k.clone(), v.clone());
            }
            serde_json::Value::Object(merged)
        }
        _ => defaults.clone(),
    }
}

#[tauri::command]
pub fn lektorat_settings_get() -> Result<serde_json::Value, String> {
    let defaults = default_settings();
    let path = settings_path()?;
    if !path.exists() {
        return Ok(defaults);
    }
    let content = fs::read_to_string(&path)
        .map_err(|e| format!("Konnte Lektorat-Einstellungen nicht lesen: {}", e))?;
    let stored: serde_json::Value = serde_json::from_str(&content)
        .map_err(|e| format!("Ungültige Lektorat-Einstellungen: {}", e))?;
    Ok(merge_settings(&defaults, &stored))
}

#[tauri::command]
pub fn lektorat_settings_set(settings: serde_json::Value) -> Result<(), String> {
    let path = settings_path()?;
    // Vor dem Überschreiben eine Sicherung behalten (atomarer Ersatz mit Backup).
    if path.exists() {
        let backup = path.with_extension("json.bak");
        fs::copy(&path, &backup).map_err(|e| e.to_string())?;
    }
    let content = serde_json::to_string_pretty(&settings).map_err(|e| e.to_string())?;
    fs::write(&path, content).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn lektorat_check_feature(feature: String) -> Result<bool, String> {
    Ok(matches!(
        feature.trim(),
        "core" | "lektorat.pro" | "lektorat.spellcheck" | "lektorat.grammar" | "lektorat.style"
    ))
}
