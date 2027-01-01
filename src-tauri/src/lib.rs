// Learn more about Tauri commands at https://tauri.app/develop/calling-rust/
#[cfg(test)]
mod command_tests;
mod commands;
mod models;
mod store;

use commands::{lessons, profiles, progress, settings, verify};
#[cfg(desktop)]
use tauri::{webview::PageLoadEvent, window::Color, Manager};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_store::Builder::new().build())
        // The main window starts hidden (tauri.conf.json) so the empty white
        // webview is never on screen. Paint it the splash color, then show it
        // once the page has loaded.
        .setup(|_app| {
            #[cfg(desktop)]
            if let Some(window) = _app.get_webview_window("main") {
                let color = match window.theme() {
                    Ok(tauri::Theme::Dark) => Color(0x1c, 0x19, 0x17, 0xff),
                    _ => Color(0xfa, 0xfa, 0xf9, 0xff),
                };
                window.set_background_color(Some(color))?;
            }
            Ok(())
        })
        .on_page_load(|_webview, _payload| {
            #[cfg(desktop)]
            if _payload.event() == PageLoadEvent::Finished {
                if let Err(error) = _webview.window().show() {
                    eprintln!("could not show the main window: {error}");
                }
            }
        })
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
