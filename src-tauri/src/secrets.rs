//! Secretos (tokens OAuth).
//!
//! - **App instalada** (release): almacén seguro del sistema. Keychain en macOS, Credential
//!   Manager en Windows y Secret Service en Linux.
//! - **Desarrollo** (`tauri dev`): un fichero solo legible por el usuario en la carpeta de datos de
//!   la app. En macOS el permiso "Permitir siempre" del llavero va ligado a la firma exacta del
//!   ejecutable, y en desarrollo el ejecutable cambia con cada recompilación: el llavero pediría
//!   la contraseña cada vez.

use tauri::AppHandle;

/// Solo se permiten estas claves, para que la UI no pueda usar el almacén para otra cosa.
const ALLOWED_KEYS: &[&str] = &["anilist-token", "mal-token"];

fn check_key(key: &str) -> Result<(), String> {
    if ALLOWED_KEYS.contains(&key) {
        Ok(())
    } else {
        Err(format!("clave no permitida: {key}"))
    }
}

#[cfg(not(debug_assertions))]
mod store {
    use tauri::AppHandle;

    const SERVICE: &str = "dev.nyhz.animeguri";

    fn entry(key: &str) -> Result<keyring::Entry, String> {
        keyring::Entry::new(SERVICE, key).map_err(|e| e.to_string())
    }

    pub fn get(_app: &AppHandle, key: &str) -> Result<Option<String>, String> {
        match entry(key)?.get_password() {
            Ok(value) => Ok(Some(value)),
            Err(keyring::Error::NoEntry) => Ok(None),
            Err(e) => Err(e.to_string()),
        }
    }

    pub fn set(_app: &AppHandle, key: &str, value: &str) -> Result<(), String> {
        entry(key)?.set_password(value).map_err(|e| e.to_string())
    }

    pub fn delete(_app: &AppHandle, key: &str) -> Result<(), String> {
        match entry(key)?.delete_credential() {
            Ok(()) | Err(keyring::Error::NoEntry) => Ok(()),
            Err(e) => Err(e.to_string()),
        }
    }
}

#[cfg(debug_assertions)]
mod store {
    use serde_json::{Map, Value};
    use std::path::PathBuf;
    use tauri::{AppHandle, Manager};

    fn path(app: &AppHandle) -> Result<PathBuf, String> {
        let dir = app.path().app_local_data_dir().map_err(|e| e.to_string())?;
        std::fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
        Ok(dir.join("dev-secrets.json"))
    }

    fn read(app: &AppHandle) -> Result<Map<String, Value>, String> {
        match std::fs::read_to_string(path(app)?) {
            Ok(text) => Ok(serde_json::from_str(&text).unwrap_or_default()),
            Err(e) if e.kind() == std::io::ErrorKind::NotFound => Ok(Map::new()),
            Err(e) => Err(e.to_string()),
        }
    }

    fn write(app: &AppHandle, map: &Map<String, Value>) -> Result<(), String> {
        let file = path(app)?;
        std::fs::write(&file, serde_json::to_string(map).map_err(|e| e.to_string())?).map_err(|e| e.to_string())?;
        // Solo el usuario puede leerlo.
        #[cfg(unix)]
        {
            use std::os::unix::fs::PermissionsExt;
            std::fs::set_permissions(&file, std::fs::Permissions::from_mode(0o600)).map_err(|e| e.to_string())?;
        }
        Ok(())
    }

    pub fn get(app: &AppHandle, key: &str) -> Result<Option<String>, String> {
        Ok(read(app)?.get(key).and_then(Value::as_str).map(str::to_string))
    }

    pub fn set(app: &AppHandle, key: &str, value: &str) -> Result<(), String> {
        let mut map = read(app)?;
        map.insert(key.to_string(), Value::String(value.to_string()));
        write(app, &map)
    }

    pub fn delete(app: &AppHandle, key: &str) -> Result<(), String> {
        let mut map = read(app)?;
        if map.remove(key).is_some() {
            write(app, &map)?;
        }
        Ok(())
    }
}

#[tauri::command]
pub fn secret_get(app: AppHandle, key: String) -> Result<Option<String>, String> {
    check_key(&key)?;
    store::get(&app, &key)
}

#[tauri::command]
pub fn secret_set(app: AppHandle, key: String, value: String) -> Result<(), String> {
    check_key(&key)?;
    store::set(&app, &key, &value)
}

#[tauri::command]
pub fn secret_delete(app: AppHandle, key: String) -> Result<(), String> {
    check_key(&key)?;
    store::delete(&app, &key)
}
