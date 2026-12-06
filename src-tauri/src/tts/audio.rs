use rodio::{DeviceSinkBuilder, MixerDeviceSink, Player};
use std::sync::{Arc, Mutex};

pub struct AudioPlayer {
    _sink: Option<MixerDeviceSink>,
    player: Option<Arc<Player>>,
}

impl AudioPlayer {
    pub fn new() -> Self {
        match DeviceSinkBuilder::open_default_sink() {
            Ok(sink_handle) => {
                let player = Player::connect_new(sink_handle.mixer());
                Self {
                    _sink: Some(sink_handle),
                    player: Some(Arc::new(player)),
                }
            }
            Err(e) => {
                eprintln!("[TTS AudioPlayer] DeviceSink error: {}", e);
                Self {
                    _sink: None,
                    player: None,
                }
            }
        }
    }

    pub fn pause(&self) {
        if let Some(player) = &self.player {
            player.pause();
        }
    }

    pub fn resume(&self) {
        if let Some(player) = &self.player {
            player.play();
        }
    }

    pub fn stop(&self) {
        if let Some(player) = &self.player {
            player.clear();
        }
    }

    pub fn set_speed(&self, rate: f32) {
        if let Some(player) = &self.player {
            player.set_speed(rate);
        }
    }

    pub fn is_paused(&self) -> bool {
        self.player.as_ref().is_some_and(|p| p.is_paused())
    }
}

impl Default for AudioPlayer {
    fn default() -> Self {
        Self::new()
    }
}

pub type SharedAudioPlayer = Arc<Mutex<AudioPlayer>>;
