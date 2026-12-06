use std::sync::Mutex;
use tauri::{AppHandle, State};

use super::models::VoiceInfo;
use super::service::TtsService;

pub type TtsStateWrapper = Mutex<TtsService>;

#[tauri::command]
pub fn tts_speak(
    app: AppHandle,
    state: State<'_, TtsStateWrapper>,
    text: String,
    lang: Option<String>,
    rate: Option<f32>,
) -> Result<(), String> {
    let service = state.lock().map_err(|e| e.to_string())?;
    let effective_lang = lang.unwrap_or_else(|| "de".to_string());
    let effective_rate = rate.unwrap_or(1.0);
    service.speak(app, text, effective_lang, effective_rate);
    Ok(())
}

#[tauri::command]
pub fn tts_pause(state: State<'_, TtsStateWrapper>) -> Result<(), String> {
    let service = state.lock().map_err(|e| e.to_string())?;
    service.pause();
    Ok(())
}

#[tauri::command]
pub fn tts_resume(state: State<'_, TtsStateWrapper>) -> Result<(), String> {
    let service = state.lock().map_err(|e| e.to_string())?;
    service.resume();
    Ok(())
}

#[tauri::command]
pub fn tts_stop(state: State<'_, TtsStateWrapper>) -> Result<(), String> {
    let service = state.lock().map_err(|e| e.to_string())?;
    service.stop();
    Ok(())
}

#[tauri::command]
pub fn tts_set_rate(state: State<'_, TtsStateWrapper>, rate: f32) -> Result<(), String> {
    let service = state.lock().map_err(|e| e.to_string())?;
    service.set_rate(rate);
    Ok(())
}

#[tauri::command]
pub fn tts_get_voices(state: State<'_, TtsStateWrapper>) -> Result<Vec<VoiceInfo>, String> {
    let service = state.lock().map_err(|e| e.to_string())?;
    Ok(service.get_voices())
}
