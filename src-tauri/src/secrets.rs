//! Secretos (tokens OAuth) en el almacén seguro del sistema: Keychain en macOS,
//! Credential Manager en Windows y Secret Service en Linux. Nunca en disco en claro.

const SERVICE: &str = "dev.nyhz.animeguri";

/// Solo se permiten estas claves, para que la UI no pueda usar el llavero para otra cosa.
const ALLOWED_KEYS: &[&str] = &["anilist-token", "mal-token"];

fn entry(key: &str) -> Result<keyring::Entry, String> {
    if !ALLOWED_KEYS.contains(&key) {
        return Err(format!("clave no permitida: {key}"));
    }
    keyring::Entry::new(SERVICE, key).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn secret_get(key: String) -> Result<Option<String>, String> {
    match entry(&key)?.get_password() {
        Ok(value) => Ok(Some(value)),
        Err(keyring::Error::NoEntry) => Ok(None),
        Err(e) => Err(e.to_string()),
    }
}

#[tauri::command]
pub fn secret_set(key: String, value: String) -> Result<(), String> {
    entry(&key)?.set_password(&value).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn secret_delete(key: String) -> Result<(), String> {
    match entry(&key)?.delete_credential() {
        Ok(()) | Err(keyring::Error::NoEntry) => Ok(()),
        Err(e) => Err(e.to_string()),
    }
}
