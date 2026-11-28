//! Servidor de loopback para recoger el redirect de OAuth (SPEC §6).
//!
//! Escucha en `127.0.0.1:47615` hasta recibir el callback o hasta que se cancele o caduque.
//! - `GET /callback` sirve una página que reenvía a `/done` tanto la query (`?code=…`, MAL)
//!   como el fragmento (`#access_token=…`, implicit grant de AniList), que el servidor no ve.
//! - `GET /done?…` devuelve los parámetros a la UI y cierra el servidor.

use std::collections::HashMap;
use std::io::{BufRead, BufReader, Write};
use std::net::{TcpListener, TcpStream};
use std::sync::atomic::{AtomicU64, Ordering};
use std::time::{Duration, Instant};

pub const PORT: u16 = 47615;
const TIMEOUT: Duration = Duration::from_secs(5 * 60);

/// Cada espera tiene un número; cancelar (o empezar otra) lo invalida y la espera termina.
static GENERATION: AtomicU64 = AtomicU64::new(0);

const CALLBACK_PAGE: &str = r#"<!doctype html>
<html lang="es"><head><meta charset="utf-8"><title>Animeguri</title></head>
<body style="background:#13101f;color:#f2eef9;font-family:system-ui;display:grid;place-items:center;height:100vh;margin:0">
<p>Conectando con Animeguri…</p>
<script>
  const params = new URLSearchParams(location.search);
  for (const [k, v] of new URLSearchParams(location.hash.slice(1))) params.set(k, v);
  location.replace("/done?" + params.toString());
</script>
</body></html>"#;

const DONE_PAGE: &str = r#"<!doctype html>
<html lang="es"><head><meta charset="utf-8"><title>Animeguri</title></head>
<body style="background:#13101f;color:#f2eef9;font-family:system-ui;display:grid;place-items:center;height:100vh;margin:0">
<div style="text-align:center"><h1 style="font-size:1.5rem">Listo</h1>
<p style="color:#9e98bb">Ya puedes cerrar esta pestaña y volver a Animeguri.</p></div>
</body></html>"#;

fn respond(stream: &mut TcpStream, status: &str, body: &str) {
    let response = format!(
        "HTTP/1.1 {status}\r\nContent-Type: text/html; charset=utf-8\r\nContent-Length: {}\r\nCache-Control: no-store\r\nConnection: close\r\n\r\n{body}",
        body.len()
    );
    let _ = stream.write_all(response.as_bytes());
    let _ = stream.flush();
}

/// Lee la línea de petición (`GET /ruta?query HTTP/1.1`) y devuelve la ruta con su query.
fn read_target(stream: &TcpStream) -> Option<String> {
    stream.set_read_timeout(Some(Duration::from_secs(5))).ok()?;
    let mut line = String::new();
    BufReader::new(stream).read_line(&mut line).ok()?;
    let mut parts = line.split_whitespace();
    match (parts.next(), parts.next()) {
        (Some("GET"), Some(target)) => Some(target.to_string()),
        _ => None,
    }
}

fn wait_for_callback(generation: u64) -> Result<HashMap<String, String>, String> {
    let listener = TcpListener::bind(("127.0.0.1", PORT))
        .map_err(|e| format!("No se puede escuchar en el puerto {PORT}: {e}"))?;
    listener.set_nonblocking(true).map_err(|e| e.to_string())?;
    let deadline = Instant::now() + TIMEOUT;

    loop {
        if GENERATION.load(Ordering::SeqCst) != generation {
            return Err("cancelled".into());
        }
        if Instant::now() > deadline {
            return Err("timeout".into());
        }
        let mut stream = match listener.accept() {
            Ok((stream, _)) => stream,
            Err(e) if e.kind() == std::io::ErrorKind::WouldBlock => {
                std::thread::sleep(Duration::from_millis(100));
                continue;
            }
            Err(e) => return Err(e.to_string()),
        };
        let _ = stream.set_nonblocking(false);
        let Some(target) = read_target(&stream) else {
            continue;
        };
        let (path, query) = target.split_once('?').unwrap_or((&target, ""));
        match path {
            "/callback" => respond(&mut stream, "200 OK", CALLBACK_PAGE),
            "/done" => {
                respond(&mut stream, "200 OK", DONE_PAGE);
                return Ok(url::form_urlencoded::parse(query.as_bytes())
                    .into_owned()
                    .collect());
            }
            _ => respond(&mut stream, "404 Not Found", ""),
        }
    }
}

/// Espera el redirect de OAuth y devuelve sus parámetros (`access_token`, `code`, `error`…).
/// Falla con "cancelled" o "timeout".
#[tauri::command]
pub async fn oauth_wait_callback() -> Result<HashMap<String, String>, String> {
    let generation = GENERATION.fetch_add(1, Ordering::SeqCst) + 1;
    // Da tiempo a que una espera anterior vea que ha sido invalidada y libere el puerto.
    tokio_sleep(Duration::from_millis(150)).await;
    tauri::async_runtime::spawn_blocking(move || wait_for_callback(generation))
        .await
        .map_err(|e| e.to_string())?
}

/// Cancela una espera en curso (p. ej. si el usuario cierra el diálogo de login).
#[tauri::command]
pub fn oauth_cancel() {
    GENERATION.fetch_add(1, Ordering::SeqCst);
}

async fn tokio_sleep(duration: Duration) {
    let _ = tauri::async_runtime::spawn_blocking(move || std::thread::sleep(duration)).await;
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::Read;

    fn get(path: &str) -> String {
        let mut stream = TcpStream::connect(("127.0.0.1", PORT)).expect("conectar");
        write!(stream, "GET {path} HTTP/1.1\r\nHost: localhost\r\n\r\n").unwrap();
        let mut response = String::new();
        stream.read_to_string(&mut response).unwrap();
        response
    }

    fn connect_when_ready(path: &str) -> String {
        for _ in 0..50 {
            if TcpStream::connect(("127.0.0.1", PORT)).is_ok() {
                return get(path);
            }
            std::thread::sleep(Duration::from_millis(20));
        }
        panic!("el servidor no ha arrancado");
    }

    #[test]
    fn sirve_la_pagina_y_devuelve_los_parametros() {
        let generation = GENERATION.fetch_add(1, Ordering::SeqCst) + 1;
        let server = std::thread::spawn(move || wait_for_callback(generation));

        // La página del callback reenvía el fragmento a /done.
        let page = connect_when_ready("/callback");
        assert!(page.starts_with("HTTP/1.1 200"));
        assert!(page.contains("location.hash"));

        assert!(get("/otra").starts_with("HTTP/1.1 404"));

        let done = get("/done?access_token=abc%2B1&token_type=Bearer&expires_in=31536000");
        assert!(done.contains("Listo"));

        let params = server.join().unwrap().expect("parámetros");
        assert_eq!(params.get("access_token").map(String::as_str), Some("abc+1"));
        assert_eq!(params.get("expires_in").map(String::as_str), Some("31536000"));
    }

    #[test]
    fn cancelar_termina_la_espera() {
        // El puerto es fijo: los tests van en serie (`--test-threads=1`) y se espera a que el
        // anterior lo libere.
        std::thread::sleep(Duration::from_millis(300));
        let generation = GENERATION.fetch_add(1, Ordering::SeqCst) + 1;
        let server = std::thread::spawn(move || wait_for_callback(generation));
        std::thread::sleep(Duration::from_millis(200));
        GENERATION.fetch_add(1, Ordering::SeqCst);
        assert_eq!(server.join().unwrap().unwrap_err(), "cancelled");
    }
}
