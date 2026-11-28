//! Actualización de la app desde sí misma.
//!
//! Cada versión se publica en GitHub con un `latest.json` firmado (lo genera el flujo
//! `.github/workflows/release.yml`). La app lo consulta, descarga el instalador, comprueba la firma
//! con la clave pública de `tauri.conf.json` y se reinicia ya actualizada.

use serde::Serialize;
use tauri::AppHandle;
use tauri_plugin_opener::OpenerExt;
use tauri_plugin_updater::UpdaterExt;

const RELEASES_URL: &str = "https://github.com/Nyhz/animeguri/releases";

#[derive(Serialize)]
pub struct UpdateInfo {
    version: String,
    notes: String,
}

/// Mira si hay publicada una versión más nueva. No descarga nada.
#[tauri::command]
pub async fn check_update(app: AppHandle) -> Result<Option<UpdateInfo>, String> {
    let update = app
        .updater()
        .map_err(|e| e.to_string())?
        .check()
        .await
        .map_err(|e| format!("No se ha podido consultar la última versión: {e}"))?;
    Ok(update.map(|u| UpdateInfo { version: u.version.clone(), notes: u.body.clone().unwrap_or_default() }))
}

/// Descarga la versión nueva, la instala y reinicia la app. `on_progress` recibe el porcentaje.
#[tauri::command]
pub async fn install_update(app: AppHandle, on_progress: tauri::ipc::Channel<u8>) -> Result<(), String> {
    let update = app
        .updater()
        .map_err(|e| e.to_string())?
        .check()
        .await
        .map_err(|e| format!("No se ha podido consultar la última versión: {e}"))?
        .ok_or("Ya tienes la última versión")?;
    let mut got: u64 = 0;
    let mut last: u8 = 0;
    update
        .download_and_install(
            |chunk, total| {
                got += chunk as u64;
                let pct = total.map_or(0, |t| (got.saturating_mul(100) / t.max(1)).min(100) as u8);
                if pct != last {
                    last = pct;
                    let _ = on_progress.send(pct);
                }
            },
            || {},
        )
        .await
        .map_err(|e| format!("No se ha podido instalar la versión nueva: {e}"))?;
    app.restart();
}

/// Versión instalada (de package.json, vía tauri.conf.json).
#[tauri::command]
pub fn app_version(app: AppHandle) -> String {
    app.package_info().version.to_string()
}

/// Abre la página de versiones (novedades) en el navegador.
#[tauri::command]
pub fn open_releases(app: AppHandle) -> Result<(), String> {
    app.opener().open_url(RELEASES_URL, None::<&str>).map_err(|e| e.to_string())
}
