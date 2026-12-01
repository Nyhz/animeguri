//! Comandos para la UI: qué se está reproduciendo ahora y el addon local de Stremio (ver el crate
//! `playback`).

use tauri::AppHandle;
use tauri_plugin_opener::OpenerExt;

#[tauri::command]
pub async fn playback_snapshot(vlc_password: Option<String>) -> Result<playback::Snapshot, String> {
    let options = playback::Options { vlc_password, vlc_port: None };
    tauri::async_runtime::spawn_blocking(move || playback::snapshot(&options))
        .await
        .map_err(|e| e.to_string())
}

/// Enciende o apaga el addon local de Stremio (experimento, ver `playback::addon`).
#[tauri::command]
pub fn stremio_addon_set(enabled: bool) -> Result<(), String> {
    if enabled {
        playback::addon::start()
    } else {
        playback::addon::stop();
        Ok(())
    }
}

/// Abre Stremio con el diálogo para instalar el addon.
#[tauri::command]
pub fn stremio_addon_install(app: AppHandle) -> Result<(), String> {
    app.opener().open_url(playback::addon::install_url(), None::<&str>).map_err(|e| e.to_string())
}
