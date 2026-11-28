//! Comando para la UI: qué se está reproduciendo ahora (ver el crate `playback`).

#[tauri::command]
pub async fn playback_snapshot(vlc_password: Option<String>) -> Result<playback::Snapshot, String> {
    let options = playback::Options { vlc_password, vlc_port: None };
    tauri::async_runtime::spawn_blocking(move || playback::snapshot(&options))
        .await
        .map_err(|e| e.to_string())
}
