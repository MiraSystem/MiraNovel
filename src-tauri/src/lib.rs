mod commands;
pub mod core;
pub mod tts;

use commands::*;
use std::sync::Mutex;
use tts::service::TtsService;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .manage(Mutex::new(TtsService::new()))
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            create_project,
            open_project,
            import_project_file,
            save_project,
            load_document,
            save_document,
            create_backup,
            restore_backup,
            search_project,
            rebuild_index,
            list_codex_entries,
            save_codex_entry,
            delete_codex_entry,
            load_atlas,
            save_atlas,
            load_scene_index,
            run_continuity_check,
            migrate_legacy_relationships,
            get_character_appearances,
            get_location_appearances,
            get_atlas_timeline,
            list_atlas_names,
            create_story_event,
            create_movement,
            import_scrivener_project,
            check_crashed_sessions,
            recover_session,
            discard_crashed_session,
            preview_compile,
            compile_project,
            export_beta_package,
            import_beta_feedback,
            list_beta_feedback,
            create_snapshot,
            list_snapshots,
            read_snapshot,
            restore_snapshot,
            record_writing_session,
            get_history_summary,
            get_manuscript_stats,
            get_system_fonts,
            pick_folder,
            pick_project,
            pick_project_file,
            pick_export_file,
            dictionary_lookup,
            dictionary_get_info,
            dictionary_parse_preview,
            dictionary_create_database,
            dictionary_get_default_target_path,
            dictionary_distribution_fetch_catalog,
            dictionary_distribution_list_installed,
            dictionary_distribution_install,
            dictionary_distribution_uninstall,
            dictionary_hunspell_get_catalog,
            dictionary_hunspell_list_status,
            dictionary_hunspell_install_component,
            dictionary_hunspell_uninstall,
            lektorat_get_status,
            lektorat_analyze,
            lektorat_cancel,
            lektorat_dict_add,
            lektorat_dict_remove,
            lektorat_dict_list,
            lektorat_ignore_add,
            lektorat_ignore_remove,
            lektorat_ignore_list,
            lektorat_engine_install,
            lektorat_engine_remove,
            lektorat_engine_status,
            lektorat_packs_list,
            lektorat_settings_get,
            lektorat_settings_set,
            lektorat_check_feature,
            tts::tts_speak,
            tts::tts_pause,
            tts::tts_resume,
            tts::tts_stop,
            tts::tts_set_rate,
            tts::tts_get_voices
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
