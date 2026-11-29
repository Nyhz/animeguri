//! Actualización de la app desde sí misma.
//!
//! Cada versión se publica en GitHub con un `latest.json` firmado (lo genera el flujo
//! `.github/workflows/release.yml`). La app lo consulta, descarga el instalador, comprueba la firma
//! con la clave pública de `tauri.conf.json` y se reinicia ya actualizada.

use std::sync::{Arc, Mutex};
use std::time::{SystemTime, UNIX_EPOCH};

use serde::Serialize;
use tauri::{AppHandle, Url};
use tauri_plugin_opener::OpenerExt;
use tauri_plugin_updater::{Updater, UpdaterExt};

const RELEASES_URL: &str = "https://github.com/Nyhz/animeguri/releases";
const LATEST_JSON: &str = "https://github.com/Nyhz/animeguri/releases/latest/download/latest.json";

#[derive(Serialize)]
pub struct UpdateInfo {
    version: String,
    notes: String,
}

#[derive(Serialize)]
pub struct CheckResult {
    /// La versión nueva, si la hay.
    update: Option<UpdateInfo>,
    /// La versión que dice GitHub que es la última, haya o no que actualizar (para poder ver qué
    /// ha recibido la app cuando dice que no hay nada nuevo).
    remote: Option<String>,
}

/// Actualizador que pide `latest.json` sin caché (con una marca de tiempo en la URL y
/// `Cache-Control: no-cache`) y apunta en `seen` la versión que ha recibido.
fn updater(app: &AppHandle, seen: Arc<Mutex<Option<String>>>) -> Result<Updater, String> {
    let now = SystemTime::now().duration_since(UNIX_EPOCH).map_or(0, |d| d.as_secs());
    let url = Url::parse(&format!("{LATEST_JSON}?t={now}")).map_err(|e| e.to_string())?;
    app.updater_builder()
        .endpoints(vec![url])
        .map_err(|e| e.to_string())?
        .header("Cache-Control", "no-cache")
        .map_err(|e| e.to_string())?
        .version_comparator(move |current, remote| {
            if let Ok(mut seen) = seen.lock() {
                *seen = Some(remote.version.to_string());
            }
            remote.version > current
        })
        .build()
        .map_err(|e| e.to_string())
}

/// Mira si hay publicada una versión más nueva. No descarga nada.
#[tauri::command]
pub async fn check_update(app: AppHandle) -> Result<CheckResult, String> {
    let seen = Arc::new(Mutex::new(None));
    let update = updater(&app, seen.clone())?
        .check()
        .await
        .map_err(|e| format!("No se ha podido consultar la última versión: {e}"))?;
    let remote = seen.lock().ok().and_then(|s| s.clone());
    Ok(CheckResult {
        update: update.map(|u| UpdateInfo { version: u.version.clone(), notes: u.body.clone().unwrap_or_default() }),
        remote,
    })
}

/// Descarga la versión nueva, la instala y reinicia la app. `on_progress` recibe el porcentaje.
#[tauri::command]
pub async fn install_update(app: AppHandle, on_progress: tauri::ipc::Channel<u8>) -> Result<(), String> {
    let update = updater(&app, Arc::new(Mutex::new(None)))?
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
