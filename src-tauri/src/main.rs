// Prevents additional console window on Windows in release, DO NOT REMOVE!!
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

/// Rounds or squares the window frame. Only Windows 11 draws one around an
/// undecorated window; Windows 10 rejects the attribute and stays square.
#[tauri::command]
fn set_window_corners(window: tauri::WebviewWindow, rounded: bool) -> tauri::Result<()> {
    #[cfg(windows)]
    {
        use windows_sys::Win32::Graphics::Dwm::{
            DwmSetWindowAttribute, DWMWA_WINDOW_CORNER_PREFERENCE, DWMWCP_DONOTROUND, DWMWCP_ROUND,
        };

        let corner = if rounded {
            DWMWCP_ROUND
        } else {
            DWMWCP_DONOTROUND
        };
        let hwnd = window.hwnd()?;
        // SAFETY: the handle belongs to a live window, and the pointer and size describe `corner`.
        unsafe {
            DwmSetWindowAttribute(
                hwnd.0,
                DWMWA_WINDOW_CORNER_PREFERENCE as u32,
                (&raw const corner).cast(),
                size_of_val(&corner) as u32,
            );
        }
    }
    #[cfg(not(windows))]
    let _ = (window, rounded);
    Ok(())
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        // After fs: restores access to the notes folder picked in an earlier run.
        .plugin(tauri_plugin_persisted_scope::init())
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![set_window_corners])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
