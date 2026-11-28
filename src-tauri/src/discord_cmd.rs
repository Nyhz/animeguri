//! Discord Rich Presence para la UI: una conexión que se abre al hacer falta y se rehace sola.

use serde_json::Value;
use std::sync::Mutex;

static CLIENT: Mutex<Option<discord::Client>> = Mutex::new(None);

fn update(client_id: &str, activity: Option<&Value>) -> Result<(), discord::Error> {
    let mut guard = CLIENT.lock().unwrap_or_else(|e| e.into_inner());
    // Una sola reconexión por llamada: si Discord se cerró o cambió el id de la app.
    for attempt in 0..2 {
        if guard.as_ref().is_none_or(|c| c.client_id() != client_id) {
            *guard = Some(discord::Client::connect(client_id)?);
        }
        let client = guard.as_mut().expect("recién conectado");
        match client.set_activity(activity) {
            Ok(()) => return Ok(()),
            Err(discord::Error::Io(_)) if attempt == 0 => *guard = None,
            Err(e) => {
                *guard = None;
                return Err(e);
            }
        }
    }
    Ok(())
}

/// Pone (o quita, con `activity: null`) la actividad en Discord.
#[tauri::command]
pub async fn discord_set_activity(client_id: String, activity: Option<Value>) -> Result<(), String> {
    tauri::async_runtime::spawn_blocking(move || update(&client_id, activity.as_ref()).map_err(|e| e.to_string()))
        .await
        .map_err(|e| e.to_string())?
}

/// Cierra la conexión con Discord (la actividad desaparece).
#[tauri::command]
pub fn discord_disconnect() {
    let mut guard = CLIENT.lock().unwrap_or_else(|e| e.into_inner());
    *guard = None;
}
