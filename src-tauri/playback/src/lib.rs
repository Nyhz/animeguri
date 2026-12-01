//! Qué se está reproduciendo en el equipo, leído de varias fuentes independientes:
//!
//! - `media_sessions`: controles multimedia del sistema (SMTC en Windows). Título, posición y
//!   duración de lo que reproduce cada app que los publica (mpv/Stremio, navegadores…).
//! - `windows`: títulos de ventana de reproductores conocidos (Stremio, VLC, mpv, MPC…).
//! - `stremio_server`: el servidor local de Stremio (`127.0.0.1:11470/stats.json`), útil con torrents.
//! - `vlc`: la interfaz web de VLC (`/requests/status.json`), si el usuario le ha puesto contraseña.
//! - `stremio_addon`: lo que Stremio le pide a nuestro addon local: el identificador exacto del
//!   episodio (`stremio_video`), no su título.
//!
//! Cada fuente informa de si está disponible en esta plataforma y de lo que ha visto, para el
//! panel de diagnóstico y para la detección de "viendo ahora".

pub mod addon;
mod http;
mod stremio;
mod vlc;
#[cfg(windows)]
mod win;

use serde::Serialize;

/// Algo que se está reproduciendo (o una ventana de reproductor), tal como lo da la fuente.
#[derive(Debug, Clone, Serialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct Signal {
    /// App de origen: id de app en SMTC, ejecutable de la ventana, "stremio", "vlc".
    pub app: String,
    pub title: String,
    /// Texto secundario: artista/álbum en SMTC, nombre de fichero en VLC…
    pub subtitle: Option<String>,
    pub position_ms: Option<u64>,
    pub duration_ms: Option<u64>,
    /// `Some(true)` reproduciendo, `Some(false)` en pausa, `None` si la fuente no lo sabe.
    pub playing: Option<bool>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SourceReport {
    /// La fuente existe en esta plataforma (y está configurada, si necesita configuración).
    pub available: bool,
    /// Explicación para el diagnóstico: por qué no está disponible, qué ha fallado…
    pub note: Option<String>,
    pub items: Vec<Signal>,
    /// Respuesta en bruto (recortada), para el diagnóstico.
    pub raw: Option<String>,
}

impl SourceReport {
    pub fn unavailable(note: impl Into<String>) -> Self {
        Self { available: false, note: Some(note.into()), items: vec![], raw: None }
    }
    pub fn failed(note: impl Into<String>) -> Self {
        Self { available: true, note: Some(note.into()), items: vec![], raw: None }
    }
    pub fn ok(items: Vec<Signal>) -> Self {
        Self { available: true, note: None, items, raw: None }
    }
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Snapshot {
    pub platform: &'static str,
    pub media_sessions: SourceReport,
    pub windows: SourceReport,
    pub stremio_server: SourceReport,
    pub vlc: SourceReport,
    pub stremio_addon: SourceReport,
    /// Lo último que Stremio ha puesto a reproducir, según el addon (`None` si está apagado).
    pub stremio_video: Option<addon::Video>,
}

#[derive(Debug, Clone, Default)]
pub struct Options {
    /// Contraseña de la interfaz web de VLC (vacía o `None`: no se consulta).
    pub vlc_password: Option<String>,
    pub vlc_port: Option<u16>,
}

/// Lee todas las fuentes. Bloquea un poco (consultas locales con timeout corto): llamar desde un
/// hilo de trabajo, no desde la UI.
pub fn snapshot(options: &Options) -> Snapshot {
    Snapshot {
        platform: std::env::consts::OS,
        media_sessions: media_sessions(),
        windows: player_windows(),
        stremio_server: stremio::stats(),
        vlc: vlc::status(options.vlc_password.as_deref(), options.vlc_port.unwrap_or(8080)),
        stremio_addon: addon::report(),
        stremio_video: addon::video(),
    }
}

#[cfg(windows)]
fn media_sessions() -> SourceReport {
    win::media_sessions()
}

#[cfg(not(windows))]
fn media_sessions() -> SourceReport {
    SourceReport::unavailable("Solo en Windows (controles multimedia del sistema).")
}

#[cfg(windows)]
fn player_windows() -> SourceReport {
    win::player_windows()
}

#[cfg(not(windows))]
fn player_windows() -> SourceReport {
    SourceReport::unavailable(
        "En macOS leer títulos de otras apps exige el permiso de grabación de pantalla; de momento solo en Windows.",
    )
}
