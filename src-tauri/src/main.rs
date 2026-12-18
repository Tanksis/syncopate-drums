// The desktop app (ADR 0025): the web app in its own window, with its files inside the program.

#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use tauri::{Manager, WebviewWindow};
use tauri_plugin_dialog::{DialogExt, MessageDialogKind};
use tauri_plugin_window_state::StateFlags;

/// Asks where to save a text file, and writes it there. Cancelling writes nothing; a write that
/// fails says so.
#[tauri::command]
async fn save_file(window: WebviewWindow, name: String, text: String) {
    let chosen = window
        .dialog()
        .file()
        .set_parent(&window)
        .set_file_name(name)
        .add_filter("Syncopate! exercises", &["json"])
        .blocking_save_file();
    let Some(chosen) = chosen else { return };
    let written = chosen
        .into_path()
        .map_err(|error| error.to_string())
        .and_then(|path| std::fs::write(path, text).map_err(|error| error.to_string()));
    if let Err(error) = written {
        window
            .dialog()
            .message(format!("The file couldn't be saved. {error}"))
            .title("Syncopate!")
            .kind(MessageDialogKind::Error)
            .parent(&window)
            .blocking_show();
    }
}

fn main() {
    tauri::Builder::default()
        // First, as it has to stop a second copy before anything else starts.
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            if let Some(window) = app.get_webview_window("main") {
                let _ = window.unminimize();
                let _ = window.set_focus();
            }
        }))
        // Restore geometry before the frontend shows the window.
        .plugin(
            tauri_plugin_window_state::Builder::default()
                // The frontend shows the window after it has drawn. Restoring visibility here
                // would expose a blank window during startup. Decorations are platform-owned.
                .with_state_flags(
                    StateFlags::SIZE
                        | StateFlags::POSITION
                        | StateFlags::MAXIMIZED
                        | StateFlags::FULLSCREEN,
                )
                .build(),
        )
        .plugin(tauri_plugin_dialog::init())
        // Opens links in the browser.
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![save_file])
        .run(tauri::generate_context!())
        .expect("Syncopate! could not start");
}
