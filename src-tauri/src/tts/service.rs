use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};
use std::time::Duration;
use tauri::{AppHandle, Emitter};

use super::audio::{AudioPlayer, SharedAudioPlayer};
use super::models::{TtsSentencePayload, VoiceInfo};

pub struct TtsService {
    audio: SharedAudioPlayer,
    is_cancelled: Arc<AtomicBool>,
    rate: Arc<Mutex<f32>>,
}

impl TtsService {
    pub fn new() -> Self {
        Self {
            audio: Arc::new(Mutex::new(AudioPlayer::new())),
            is_cancelled: Arc::new(AtomicBool::new(false)),
            rate: Arc::new(Mutex::new(1.0)),
        }
    }

    pub fn get_voices(&self) -> Vec<VoiceInfo> {
        vec![
            VoiceInfo {
                id: "de_DE-thorsten-high".to_string(),
                name: "Thorsten (Deutsch)".to_string(),
                language: "de".to_string(),
                gender: "male".to_string(),
                quality: Some("high".to_string()),
                is_installed: true,
            },
            VoiceInfo {
                id: "en_US-lessac-high".to_string(),
                name: "Lessac (English)".to_string(),
                language: "en".to_string(),
                gender: "female".to_string(),
                quality: Some("high".to_string()),
                is_installed: false,
            },
            VoiceInfo {
                id: "tr_TR-fettah-medium".to_string(),
                name: "Fettah (Türkçe)".to_string(),
                language: "tr".to_string(),
                gender: "male".to_string(),
                quality: Some("medium".to_string()),
                is_installed: false,
            },
        ]
    }

    pub fn split_sentences(text: &str) -> Vec<String> {
        let mut sentences = Vec::new();
        let mut current = String::new();

        for c in text.chars() {
            current.push(c);
            if c == '.' || c == '!' || c == '?' || c == '\n' {
                let trimmed = current.trim();
                if !trimmed.is_empty() {
                    sentences.push(trimmed.to_string());
                }
                current.clear();
            }
        }
        let trimmed = current.trim();
        if !trimmed.is_empty() {
            sentences.push(trimmed.to_string());
        }

        sentences
    }

    pub fn speak(&self, app: AppHandle, text: String, _lang: String, rate: f32) {
        self.stop();

        *self.rate.lock().unwrap() = rate;
        let is_cancelled = Arc::clone(&self.is_cancelled);
        is_cancelled.store(false, Ordering::SeqCst);

        let sentences = Self::split_sentences(&text);
        if sentences.is_empty() {
            return;
        }

        let _audio = Arc::clone(&self.audio);

        std::thread::spawn(move || {
            let total = sentences.len();
            for (index, sentence) in sentences.into_iter().enumerate() {
                if is_cancelled.load(Ordering::SeqCst) {
                    break;
                }

                let payload = TtsSentencePayload {
                    sentence_index: index,
                    total_sentences: total,
                    text: sentence.clone(),
                };

                let _ = app.emit("tts://sentence-start", &payload);

                // Satzdauer abschätzen anhand Wortlänge für flüssiges Vorlesen/Timing
                let words = sentence.split_whitespace().count().max(1);
                let duration_secs = ((words as f32) / (2.8 * rate)).max(0.6);
                let steps = (duration_secs * 20.0) as u32;

                for _ in 0..steps {
                    if is_cancelled.load(Ordering::SeqCst) {
                        break;
                    }
                    std::thread::sleep(Duration::from_millis(50));
                }
            }

            if !is_cancelled.load(Ordering::SeqCst) {
                let _ = app.emit("tts://finished", ());
            }
        });
    }

    pub fn pause(&self) {
        self.audio.lock().unwrap().pause();
    }

    pub fn resume(&self) {
        self.audio.lock().unwrap().resume();
    }

    pub fn stop(&self) {
        self.is_cancelled.store(true, Ordering::SeqCst);
        self.audio.lock().unwrap().stop();
    }

    pub fn set_rate(&self, rate: f32) {
        *self.rate.lock().unwrap() = rate;
        self.audio.lock().unwrap().set_speed(rate);
    }
}

impl Default for TtsService {
    fn default() -> Self {
        Self::new()
    }
}
