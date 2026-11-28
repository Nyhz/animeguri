//! Interfaz web de VLC (`/requests/status.json`). Hay que activarla en VLC y ponerle contraseña:
//! Preferencias > Todo > Interfaz > Interfaces principales > Web, y Lua > Contraseña.

use crate::http::{base64, clip, get_local};
use crate::{Signal, SourceReport};
use serde_json::Value;

pub fn status(password: Option<&str>, port: u16) -> SourceReport {
    let Some(password) = password.filter(|p| !p.is_empty()) else {
        return SourceReport::unavailable("Sin configurar: pon la contraseña de la interfaz web de VLC en Ajustes.");
    };
    let auth = format!("Basic {}", base64(format!(":{password}").as_bytes()));
    let response = match get_local(port, "/requests/status.json", &[("Authorization", auth)]) {
        Ok(r) => r,
        Err(_) => return SourceReport::failed(format!("VLC no responde en el puerto {port} (¿abierto y con la interfaz web activada?).")),
    };
    match response.status {
        200 => {}
        401 => return SourceReport::failed("VLC rechaza la contraseña."),
        other => return SourceReport::failed(format!("VLC respondió {other}.")),
    }
    let json: Value = match serde_json::from_str(&response.body) {
        Ok(v) => v,
        Err(e) => return SourceReport::failed(format!("Respuesta no válida de VLC: {e}")),
    };
    let mut report = SourceReport::ok(parse_status(&json).into_iter().collect());
    report.raw = Some(clip(&response.body, 1500));
    report
}

fn parse_status(json: &Value) -> Option<Signal> {
    let state = json.get("state")?.as_str()?;
    if state == "stopped" {
        return None;
    }
    let meta = json.pointer("/information/category/meta")?;
    let filename = meta.get("filename").and_then(Value::as_str).map(str::to_string);
    let title = meta
        .get("title")
        .and_then(Value::as_str)
        .map(str::to_string)
        .or_else(|| filename.clone())?;
    let seconds = |key: &str| json.get(key).and_then(Value::as_u64).map(|s| s * 1000);
    Some(Signal {
        app: "vlc".into(),
        title,
        subtitle: filename,
        position_ms: seconds("time"),
        duration_ms: seconds("length"),
        playing: Some(state == "playing"),
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn lee_titulo_posicion_y_estado() {
        let json: Value = serde_json::from_str(
            r#"{"state":"playing","time":300,"length":1420,
                "information":{"category":{"meta":{"filename":"[SubsPlease] Frieren - 07 (1080p).mkv"}}}}"#,
        )
        .unwrap();
        let s = parse_status(&json).unwrap();
        assert_eq!(s.title, "[SubsPlease] Frieren - 07 (1080p).mkv");
        assert_eq!(s.position_ms, Some(300_000));
        assert_eq!(s.duration_ms, Some(1_420_000));
        assert_eq!(s.playing, Some(true));
    }

    #[test]
    fn parado_no_es_nada() {
        let json: Value = serde_json::from_str(r#"{"state":"stopped"}"#).unwrap();
        assert!(parse_status(&json).is_none());
    }
}
