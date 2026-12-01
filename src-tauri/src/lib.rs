mod discord_cmd;
mod oauth;
mod playback_cmd;
mod secrets;
mod updates;
mod window;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(
            tauri_plugin_window_state::Builder::new()
                .with_state_flags(window::state_flags())
                .build(),
        )
        .setup(|app| Ok(window::setup(app)?))
        .invoke_handler(tauri::generate_handler![
            discord_cmd::discord_set_activity,
            discord_cmd::discord_disconnect,
            oauth::oauth_wait_callback,
            oauth::oauth_cancel,
            playback_cmd::playback_snapshot,
            playback_cmd::stremio_addon_set,
            playback_cmd::stremio_addon_install,
            secrets::secret_get,
            secrets::secret_set,
            secrets::secret_delete,
            updates::check_update,
            updates::install_update,
            updates::app_version,
            updates::open_releases,
        ])
        .run(tauri::generate_context!())
        .expect("error al arrancar la app");
}
