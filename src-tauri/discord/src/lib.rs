//! Cliente mínimo de Discord Rich Presence por IPC local, sin dependencias.
//!
//! Discord escucha en `\\.\pipe\discord-ipc-N` (Windows) o en un socket `discord-ipc-N` dentro
//! del directorio temporal (macOS/Linux), con N de 0 a 9. Cada mensaje es un marco:
//! `op: u32 LE`, `longitud: u32 LE` y el JSON. Primero un saludo (op 0) con el id de la app y luego
//! comandos (op 1) como `SET_ACTIVITY`.

use serde_json::{Value, json};
use std::io::{Read, Write};
use std::time::{SystemTime, UNIX_EPOCH};

const OP_HANDSHAKE: u32 = 0;
const OP_FRAME: u32 = 1;
const OP_CLOSE: u32 = 2;

trait Stream: Read + Write + Send {}
impl<T: Read + Write + Send> Stream for T {}

/// Conexión abierta con Discord para un id de aplicación.
pub struct Client {
    stream: Box<dyn Stream>,
    client_id: String,
}

#[derive(Debug)]
pub enum Error {
    /// Discord no está abierto (ningún `discord-ipc-N` responde).
    NotRunning,
    /// Discord ha rechazado algo (id de app inválido, actividad mal formada…).
    Rejected(String),
    Io(std::io::Error),
}

impl std::fmt::Display for Error {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            Error::NotRunning => write!(f, "Discord no está abierto"),
            Error::Rejected(msg) => write!(f, "Discord lo ha rechazado: {msg}"),
            Error::Io(e) => write!(f, "Error de conexión con Discord: {e}"),
        }
    }
}

impl From<std::io::Error> for Error {
    fn from(e: std::io::Error) -> Self {
        Error::Io(e)
    }
}

impl Client {
    /// Se conecta a Discord y saluda con el id de la aplicación.
    pub fn connect(client_id: &str) -> Result<Self, Error> {
        let stream = open_ipc().ok_or(Error::NotRunning)?;
        Self::handshake(stream, client_id)
    }

    fn handshake(stream: Box<dyn Stream>, client_id: &str) -> Result<Self, Error> {
        let mut client = Client { stream, client_id: client_id.to_string() };
        client.send(OP_HANDSHAKE, &json!({ "v": 1, "client_id": client_id }))?;
        let (op, reply) = client.receive()?;
        if op == OP_CLOSE || reply.get("evt").and_then(Value::as_str) == Some("ERROR") {
            return Err(Error::Rejected(error_message(&reply)));
        }
        Ok(client)
    }

    pub fn client_id(&self) -> &str {
        &self.client_id
    }

    /// Pone la actividad (o la quita con `None`).
    pub fn set_activity(&mut self, activity: Option<&Value>) -> Result<(), Error> {
        let payload = json!({
            "cmd": "SET_ACTIVITY",
            "args": { "pid": std::process::id(), "activity": activity },
            "nonce": nonce(),
        });
        self.send(OP_FRAME, &payload)?;
        let (op, reply) = self.receive()?;
        if op == OP_CLOSE || reply.get("evt").and_then(Value::as_str) == Some("ERROR") {
            return Err(Error::Rejected(error_message(&reply)));
        }
        Ok(())
    }

    fn send(&mut self, op: u32, payload: &Value) -> Result<(), Error> {
        let body = serde_json::to_vec(payload).expect("JSON serializable");
        let mut frame = Vec::with_capacity(8 + body.len());
        frame.extend_from_slice(&op.to_le_bytes());
        frame.extend_from_slice(&(body.len() as u32).to_le_bytes());
        frame.extend_from_slice(&body);
        self.stream.write_all(&frame)?;
        self.stream.flush()?;
        Ok(())
    }

    fn receive(&mut self) -> Result<(u32, Value), Error> {
        let mut header = [0u8; 8];
        self.stream.read_exact(&mut header)?;
        let op = u32::from_le_bytes(header[0..4].try_into().expect("4 bytes"));
        let len = u32::from_le_bytes(header[4..8].try_into().expect("4 bytes")) as usize;
        let mut body = vec![0u8; len];
        self.stream.read_exact(&mut body)?;
        Ok((op, serde_json::from_slice(&body).unwrap_or(Value::Null)))
    }
}

impl Drop for Client {
    fn drop(&mut self) {
        let _ = self.send(OP_CLOSE, &json!({}));
    }
}

fn error_message(reply: &Value) -> String {
    reply
        .pointer("/data/message")
        .or_else(|| reply.get("message"))
        .and_then(Value::as_str)
        .unwrap_or("error desconocido")
        .to_string()
}

fn nonce() -> String {
    let nanos = SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.as_nanos()).unwrap_or(0);
    format!("animeguri-{nanos}")
}

#[cfg(windows)]
fn open_ipc() -> Option<Box<dyn Stream>> {
    (0..10).find_map(|i| {
        std::fs::OpenOptions::new()
            .read(true)
            .write(true)
            .open(format!(r"\\.\pipe\discord-ipc-{i}"))
            .ok()
            .map(|f| Box::new(f) as Box<dyn Stream>)
    })
}

#[cfg(unix)]
fn open_ipc() -> Option<Box<dyn Stream>> {
    use std::os::unix::net::UnixStream;
    let base = ["XDG_RUNTIME_DIR", "TMPDIR", "TMP", "TEMP"]
        .iter()
        .find_map(|k| std::env::var(k).ok())
        .unwrap_or_else(|| "/tmp".into());
    // Discord normal, y las variantes empaquetadas de Linux (Flatpak, Snap).
    let dirs = [
        base.clone(),
        format!("{base}/app/com.discordapp.Discord"),
        format!("{base}/snap.discord"),
    ];
    dirs.iter().find_map(|dir| {
        (0..10).find_map(|i| {
            UnixStream::connect(format!("{}/discord-ipc-{i}", dir.trim_end_matches('/')))
                .ok()
                .map(|s| Box::new(s) as Box<dyn Stream>)
        })
    })
}

#[cfg(all(test, unix))]
mod tests {
    use super::*;
    use std::os::unix::net::UnixStream;

    fn read_frame(s: &mut UnixStream) -> (u32, Value) {
        let mut header = [0u8; 8];
        s.read_exact(&mut header).unwrap();
        let op = u32::from_le_bytes(header[0..4].try_into().unwrap());
        let len = u32::from_le_bytes(header[4..8].try_into().unwrap()) as usize;
        let mut body = vec![0u8; len];
        s.read_exact(&mut body).unwrap();
        (op, serde_json::from_slice(&body).unwrap())
    }

    fn write_frame(s: &mut UnixStream, op: u32, v: &Value) {
        let body = serde_json::to_vec(v).unwrap();
        s.write_all(&op.to_le_bytes()).unwrap();
        s.write_all(&(body.len() as u32).to_le_bytes()).unwrap();
        s.write_all(&body).unwrap();
    }

    #[test]
    fn saluda_y_pone_la_actividad() {
        let (ours, mut discord) = UnixStream::pair().unwrap();
        let server = std::thread::spawn(move || {
            let (op, hello) = read_frame(&mut discord);
            assert_eq!(op, OP_HANDSHAKE);
            assert_eq!(hello["client_id"], "123");
            write_frame(&mut discord, OP_FRAME, &json!({ "cmd": "DISPATCH", "evt": "READY" }));
            let (op, cmd) = read_frame(&mut discord);
            assert_eq!(op, OP_FRAME);
            assert_eq!(cmd["cmd"], "SET_ACTIVITY");
            assert_eq!(cmd["args"]["activity"]["details"], "Sousou no Frieren");
            write_frame(&mut discord, OP_FRAME, &json!({ "cmd": "SET_ACTIVITY", "evt": null }));
        });
        let mut client = Client::handshake(Box::new(ours), "123").unwrap();
        client.set_activity(Some(&json!({ "type": 3, "details": "Sousou no Frieren" }))).unwrap();
        server.join().unwrap();
    }

    #[test]
    fn id_de_app_rechazado() {
        let (ours, mut discord) = UnixStream::pair().unwrap();
        let server = std::thread::spawn(move || {
            read_frame(&mut discord);
            write_frame(&mut discord, OP_CLOSE, &json!({ "code": 4000, "message": "Invalid Client ID" }));
        });
        let err = Client::handshake(Box::new(ours), "nope").err().unwrap();
        assert!(matches!(err, Error::Rejected(ref m) if m == "Invalid Client ID"));
        server.join().unwrap();
    }
}
