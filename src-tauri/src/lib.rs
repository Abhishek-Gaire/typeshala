// Learn more about Tauri commands at https://tauri.app/develop/calling-rust/
#[cfg(test)]
mod command_tests;
mod commands;
mod models;
mod store;

use commands::{lessons, profiles, progress, settings, verify};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_store::Builder::new().build())
        .invoke_handler(tauri::generate_handler![
            lessons::load_lessons,
            lessons::get_lesson,
            progress::save_result,
            progress::get_progress,
            settings::get_settings,
            settings::save_settings,
            profiles::initialize_profiles,
            profiles::get_profiles,
            profiles::create_profile,
            profiles::rename_profile,
            profiles::set_active_profile,
            profiles::reset_profile_progress,
            verify::verify_log
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
