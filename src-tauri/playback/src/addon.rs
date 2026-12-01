//! Addon local de Stremio. Stremio no avisa de lo que reproduce, y el título que publica en los
//! controles multimedia es el que trae cada fichero (a veces ni nombra la serie). Pero al empezar
//! un vídeo pide subtítulos a todos los addons que los ofrecen, y en esa petición va el
//! identificador exacto (`tt13706018:1:13`: serie, temporada, episodio). Este addon no ofrece
//! nada: contesta listas vacías y recuerda lo último que Stremio ha puesto a reproducir.
//!
//! Comprobado con Stremio 5.0.28 en Windows (2026-12-01): la petición llega 1–2 s después de
//! empezar el vídeo (dos veces: la segunda añade `videoHash`), también en el salto automático al
//! siguiente y al abrir desde "Continue watching". Los identificadores son siempre de IMDb.
//!
//! Escucha solo en `127.0.0.1` y solo mientras está activado. Se instala en Stremio pegando
//! `http://127.0.0.1:47616/manifest.json` en su buscador de addons (o con `install_url`).

use crate::http::clip;
use crate::{Signal, SourceReport};
use serde::Serialize;
use serde_json::json;
use std::collections::VecDeque;
use std::io::{BufRead, BufReader, Write};
use std::net::{SocketAddr, TcpListener, TcpStream};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex, MutexGuard};
use std::time::{Duration, SystemTime, UNIX_EPOCH};

pub const PORT: u16 = 47616;
/// Peticiones que se recuerdan para el diagnóstico.
const LOG_SIZE: usize = 40;
/// Cuántas se enseñan como tarjetas (las demás quedan en la respuesta en bruto).
const SHOWN: usize = 6;

/// Una petición de Stremio al addon.
#[derive(Debug, Clone, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct Request {
    /// Cuándo llegó (ms desde epoch).
    pub at: u64,
    /// `manifest`, `subtitles`, `stream` u `other`.
    pub resource: String,
    /// `series`, `movie`…
    pub media_type: Option<String>,
    /// Identificador del vídeo tal como lo da Stremio (`tt13706018:1:13`, `kitsu:12345:5`…).
    pub id: Option<String>,
    /// Datos extra de la petición (`filename=…&videoSize=…`), ya decodificados.
    pub extra: Option<String>,
    /// Ruta tal como llegó.
    pub path: String,
    /// Desde dónde se pidió (cabecera `Origin`).
    pub origin: Option<String>,
    pub user_agent: Option<String>,
}

struct Running {
    stop: Arc<AtomicBool>,
}

#[derive(Default)]
struct State {
    running: Option<Running>,
    error: Option<String>,
    log: VecDeque<Request>,
}

static STATE: Mutex<State> = Mutex::new(State { running: None, error: None, log: VecDeque::new() });

fn state() -> MutexGuard<'static, State> {
    STATE.lock().unwrap_or_else(|e| e.into_inner())
}

fn now_ms() -> u64 {
    SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.as_millis() as u64).unwrap_or(0)
}

/// Dirección del manifiesto, para instalarlo en Stremio.
pub fn manifest_url() -> String {
    format!("http://127.0.0.1:{PORT}/manifest.json")
}

/// Enlace que abre Stremio con el diálogo de instalación. No vale `stremio://127.0.0.1:…`: Stremio
/// lo convierte a `https://`, y un addon local solo habla `http`.
pub fn install_url() -> String {
    format!("stremio:///addons?addon=http%3A%2F%2F127.0.0.1%3A{PORT}%2Fmanifest.json")
}

/// Empieza a escuchar. No hace nada si ya estaba escuchando.
pub fn start() -> Result<(), String> {
    let mut state = state();
    if state.running.is_some() {
        return Ok(());
    }
    let listener = match TcpListener::bind(SocketAddr::from(([127, 0, 0, 1], PORT))) {
        Ok(l) => l,
        Err(e) => {
            let message = format!("No se ha podido escuchar en el puerto {PORT}: {e}");
            state.error = Some(message.clone());
            return Err(message);
        }
    };
    let stop = Arc::new(AtomicBool::new(false));
    let flag = stop.clone();
    std::thread::spawn(move || {
        for stream in listener.incoming() {
            if flag.load(Ordering::SeqCst) {
                break;
            }
            if let Ok(stream) = stream {
                // Cada petición en su hilo: una conexión que no envía nada no bloquea a las demás.
                std::thread::spawn(move || handle(stream));
            }
        }
    });
    state.running = Some(Running { stop });
    state.error = None;
    Ok(())
}

/// Deja de escuchar. Lo ya apuntado se conserva para el diagnóstico.
pub fn stop() {
    let running = state().running.take();
    if let Some(running) = running {
        running.stop.store(true, Ordering::SeqCst);
        // Despierta al `accept` para que vea la señal y suelte el puerto.
        let addr = SocketAddr::from(([127, 0, 0, 1], PORT));
        let _ = TcpStream::connect_timeout(&addr, Duration::from_millis(300));
    }
}

/// Lo último que Stremio ha puesto a reproducir, según lo que le ha pedido al addon.
#[derive(Debug, Clone, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct Video {
    /// `series` o `movie`.
    pub media_type: String,
    /// `tt13706018:1:13` (serie:temporada:episodio) o `tt5311514` (película).
    pub id: String,
    /// Nombre del fichero, si Stremio lo dice.
    pub filename: Option<String>,
    /// Cuándo lo pidió por primera vez (ms desde epoch): más o menos cuando empezó el vídeo.
    pub at: u64,
}

/// Valor de una clave del extra (`filename=…&videoSize=…`).
fn extra_value(extra: &str, key: &str) -> Option<String> {
    extra
        .split('&')
        .find_map(|pair| pair.strip_prefix(key).and_then(|rest| rest.strip_prefix('=')))
        .map(str::to_string)
        .filter(|v| !v.is_empty())
}

fn last_video(log: &VecDeque<Request>) -> Option<Video> {
    let last = log.iter().rev().find(|r| r.resource == "subtitles")?;
    let (media_type, id) = (last.media_type.clone()?, last.id.clone()?);
    // Stremio pide dos veces por vídeo: cuenta la primera de la racha.
    let first = log
        .iter()
        .rev()
        .filter(|r| r.resource == "subtitles")
        .take_while(|r| r.id.as_deref() == Some(id.as_str()) && last.at.saturating_sub(r.at) < 60_000)
        .last()
        .unwrap_or(last);
    let filename = log
        .iter()
        .rev()
        .filter(|r| r.resource == "subtitles" && r.id.as_deref() == Some(id.as_str()))
        .find_map(|r| r.extra.as_deref().and_then(|e| extra_value(e, "filename")));
    Some(Video { media_type, id, filename, at: first.at })
}

/// Lo último que Stremio ha puesto a reproducir, o `None` si el addon está apagado o no ha
/// recibido nada.
pub fn video() -> Option<Video> {
    let state = state();
    state.running.as_ref()?;
    last_video(&state.log)
}

/// Lo que ha visto el addon, para el diagnóstico.
pub fn report() -> SourceReport {
    let state = state();
    if state.running.is_none() {
        return match &state.error {
            Some(error) => SourceReport::failed(error.clone()),
            None => SourceReport::unavailable(
                "Desactivado: actívalo en Ajustes → Reproducción → Addon de Stremio.",
            ),
        };
    }
    let now = now_ms();
    let items: Vec<Signal> = state
        .log
        .iter()
        .rev()
        .filter(|r| r.resource == "subtitles" || r.resource == "stream")
        .take(SHOWN)
        .map(|r| to_signal(r, now))
        .collect();
    let installed = state.log.iter().any(|r| r.resource == "manifest");
    let note = if state.log.is_empty() {
        format!("Escuchando en {}. Stremio aún no ha pedido nada: instálalo en Stremio.", manifest_url())
    } else if items.is_empty() {
        "Stremio ha leído el addon, pero aún no ha pedido nada al reproducir.".to_string()
    } else {
        format!(
            "{} peticiones recibidas{}.",
            state.log.len(),
            if installed { "" } else { " (sin leer el manifiesto en esta sesión)" }
        )
    };
    let raw = serde_json::to_string_pretty(&state.log.iter().rev().collect::<Vec<_>>()).ok();
    SourceReport { available: true, note: Some(note), items, raw: raw.map(|r| clip(&r, 12_000)) }
}

fn to_signal(request: &Request, now: u64) -> Signal {
    let ago = now.saturating_sub(request.at) / 1000;
    let what = if request.resource == "subtitles" { "al reproducir" } else { "al abrir las fuentes" };
    let mut subtitle = format!("{what} · hace {ago} s");
    if let Some(extra) = &request.extra {
        subtitle.push_str(&format!(" · {}", clip(extra, 300)));
    }
    Signal {
        app: "stremio (addon)".into(),
        title: format!(
            "{} · {}",
            request.media_type.as_deref().unwrap_or("?"),
            request.id.as_deref().unwrap_or("?")
        ),
        subtitle: Some(subtitle),
        ..Default::default()
    }
}

fn manifest() -> String {
    json!({
        "id": "app.animeguri.stremio",
        "version": "0.2.0",
        "name": "Animeguri",
        "description": "Le dice a Animeguri qué episodio estás viendo, para llevar tu lista de AniList. No añade fuentes ni subtítulos. Solo funciona con Animeguri abierta en este ordenador.",
        // Sin `idPrefixes`: interesan todos los identificadores (IMDb, Kitsu…).
        // Solo `subtitles`: es lo que Stremio pide al reproducir. (`stream` solo llega al abrir la
        // lista de fuentes, no al reproducir.)
        "resources": ["subtitles"],
        "types": ["series", "movie", "anime", "other"],
        "catalogs": [],
        "behaviorHints": { "configurable": false, "configurationRequired": false }
    })
    .to_string()
}

/// Decodifica `%XX` (los identificadores y el extra llegan codificados en la ruta).
fn percent_decode(text: &str) -> String {
    let bytes = text.as_bytes();
    let mut out = Vec::with_capacity(bytes.len());
    let mut i = 0;
    while i < bytes.len() {
        let hex = (bytes[i] == b'%')
            .then(|| text.get(i + 1..i + 3))
            .flatten()
            .and_then(|h| u8::from_str_radix(h, 16).ok());
        match hex {
            Some(byte) => {
                out.push(byte);
                i += 3;
            }
            None => {
                out.push(bytes[i]);
                i += 1;
            }
        }
    }
    String::from_utf8_lossy(&out).into_owned()
}

/// Interpreta la ruta de una petición de addon: `/{recurso}/{tipo}/{id}[/{extra}].json`.
fn parse(path: &str, at: u64, origin: Option<String>, user_agent: Option<String>) -> Request {
    let clean = path.split('?').next().unwrap_or(path);
    let mut request = Request {
        at,
        resource: "other".into(),
        media_type: None,
        id: None,
        extra: None,
        path: path.to_string(),
        origin,
        user_agent,
    };
    if clean == "/manifest.json" {
        request.resource = "manifest".into();
        return request;
    }
    let Some(body) = clean.strip_suffix(".json") else {
        return request;
    };
    let parts: Vec<&str> = body.trim_start_matches('/').split('/').collect();
    if let [resource @ ("subtitles" | "stream"), media_type, id, rest @ ..] = parts.as_slice() {
        request.resource = (*resource).to_string();
        request.media_type = Some(percent_decode(media_type));
        request.id = Some(percent_decode(id));
        request.extra = rest.first().map(|e| percent_decode(e)).filter(|e| !e.is_empty());
    }
    request
}

/// Cuerpo de la respuesta para cada recurso (`None`: no existe).
fn body_for(request: &Request) -> Option<String> {
    match request.resource.as_str() {
        "manifest" => Some(manifest()),
        "subtitles" => Some(r#"{"subtitles":[]}"#.to_string()),
        "stream" => Some(r#"{"streams":[]}"#.to_string()),
        _ => None,
    }
}

// Stremio pide desde su interfaz web: hace falta CORS, y permiso para llegar a la red local.
const CORS: &str = "Access-Control-Allow-Origin: *\r\nAccess-Control-Allow-Methods: GET, OPTIONS\r\nAccess-Control-Allow-Headers: *\r\nAccess-Control-Allow-Private-Network: true\r\nAccess-Control-Max-Age: 600\r\n";

fn respond(stream: &mut TcpStream, status: &str, body: &str) {
    let response = format!(
        "HTTP/1.1 {status}\r\nContent-Type: application/json; charset=utf-8\r\nContent-Length: {}\r\n{CORS}Cache-Control: no-store\r\nConnection: close\r\n\r\n{body}",
        body.len()
    );
    let _ = stream.write_all(response.as_bytes());
    let _ = stream.flush();
}

fn handle(mut stream: TcpStream) {
    stream.set_read_timeout(Some(Duration::from_secs(3))).ok();
    stream.set_write_timeout(Some(Duration::from_secs(3))).ok();
    let mut reader = BufReader::new(&stream);
    let mut line = String::new();
    if reader.read_line(&mut line).is_err() {
        return;
    }
    let mut parts = line.split_whitespace();
    let (Some(method), Some(target)) = (parts.next(), parts.next()) else {
        return;
    };
    let (method, target) = (method.to_string(), target.to_string());

    let mut origin = None;
    let mut user_agent = None;
    // Cabeceras, hasta la línea en blanco (con tope, por si alguien envía basura).
    for _ in 0..64 {
        let mut header = String::new();
        match reader.read_line(&mut header) {
            Ok(n) if n > 2 => {}
            _ => break,
        }
        if let Some((name, value)) = header.split_once(':') {
            match name.trim().to_ascii_lowercase().as_str() {
                "origin" => origin = Some(value.trim().to_string()),
                "user-agent" => user_agent = Some(value.trim().to_string()),
                _ => {}
            }
        }
    }

    if method == "OPTIONS" {
        respond(&mut stream, "204 No Content", "");
        return;
    }
    if method != "GET" {
        respond(&mut stream, "405 Method Not Allowed", r#"{"error":"method"}"#);
        return;
    }
    let request = parse(&target, now_ms(), origin, user_agent);
    match body_for(&request) {
        Some(body) => respond(&mut stream, "200 OK", &body),
        None => respond(&mut stream, "404 Not Found", r#"{"error":"not found"}"#),
    }
    let mut state = state();
    // El aviso para soltar el puerto (`stop`) no es una petición.
    if state.running.is_none() {
        return;
    }
    state.log.push_back(request);
    while state.log.len() > LOG_SIZE {
        state.log.pop_front();
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn entiende_la_peticion_de_subtitulos_al_reproducir() {
        let r = parse(
            "/subtitles/series/tt13706018%3A1%3A13/filename=%5BSubs%5D%20Spy%20x%20Family%20-%2013.mkv&videoSize=123.json",
            1,
            None,
            None,
        );
        assert_eq!(r.resource, "subtitles");
        assert_eq!(r.media_type.as_deref(), Some("series"));
        assert_eq!(r.id.as_deref(), Some("tt13706018:1:13"));
        assert_eq!(r.extra.as_deref(), Some("filename=[Subs] Spy x Family - 13.mkv&videoSize=123"));
    }

    #[test]
    fn entiende_identificadores_de_kitsu_y_peliculas() {
        let r = parse("/stream/series/kitsu:46474:5.json", 1, None, None);
        assert_eq!((r.resource.as_str(), r.id.as_deref()), ("stream", Some("kitsu:46474:5")));
        assert_eq!(r.extra, None);
        let r = parse("/subtitles/movie/tt5311514.json", 1, None, None);
        assert_eq!((r.media_type.as_deref(), r.id.as_deref()), (Some("movie"), Some("tt5311514")));
    }

    #[test]
    fn lo_demas_no_existe() {
        assert!(body_for(&parse("/meta/series/tt1.json", 1, None, None)).is_none());
        assert!(body_for(&parse("/", 1, None, None)).is_none());
        assert!(body_for(&parse("/subtitles/series.json", 1, None, None)).is_none());
    }

    #[test]
    fn el_manifiesto_pide_subtitulos_para_cualquier_identificador() {
        let manifest: serde_json::Value = serde_json::from_str(&manifest()).unwrap();
        assert_eq!(manifest["resources"], json!(["subtitles"]));
        assert!(manifest.get("idPrefixes").is_none());
        assert_eq!(body_for(&parse("/manifest.json", 1, None, None)), Some(super::manifest()));
    }

    #[test]
    fn el_enlace_de_instalacion_lleva_la_direccion_http_del_manifiesto() {
        let link = install_url();
        let encoded = link.strip_prefix("stremio:///addons?addon=").unwrap();
        assert_eq!(percent_decode(encoded), manifest_url());
    }

    #[test]
    fn el_ultimo_video_es_la_primera_peticion_de_la_racha() {
        let sub = |id: &str, at: u64, extra: &str| {
            let mut r = parse(&format!("/subtitles/series/{id}/{extra}.json"), at, None, None);
            r.at = at;
            r
        };
        let mut log = VecDeque::new();
        assert_eq!(last_video(&log), None);
        log.push_back(sub("tt1:1:13", 1_000, "filename=a.mkv&videoSize=1"));
        log.push_back(sub("tt1:1:13", 6_000, "filename=a.mkv&videoSize=1&videoHash=x"));
        log.push_back(parse("/stream/series/tt9:1:1.json", 7_000, None, None));
        let video = last_video(&log).unwrap();
        assert_eq!((video.id.as_str(), video.at), ("tt1:1:13", 1_000));
        assert_eq!(video.filename.as_deref(), Some("a.mkv"));
        // El mismo episodio otra vez, mucho después, es otra reproducción.
        log.push_back(sub("tt1:1:13", 900_000, "filename=a.mkv"));
        assert_eq!(last_video(&log).unwrap().at, 900_000);
        // Y el siguiente episodio sustituye al anterior.
        log.push_back(sub("tt1:1:14", 950_000, "videoSize=2"));
        let video = last_video(&log).unwrap();
        assert_eq!((video.id.as_str(), video.at, video.filename), ("tt1:1:14", 950_000, None));
    }

    #[test]
    fn decodifica_utf8_y_tolera_porcentajes_sueltos() {
        assert_eq!(percent_decode("Pok%C3%A9mon%20100%"), "Pokémon 100%");
        assert_eq!(percent_decode("%zz"), "%zz");
    }
}
