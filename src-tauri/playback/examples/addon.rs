//! Arranca el addon local de Stremio y enseña lo que recibe, sin abrir la app:
//! `cargo run --example addon`, instalar `http://127.0.0.1:47616/manifest.json` en Stremio y
//! reproducir algo.

use std::time::Duration;

fn main() {
    if let Err(error) = playback::addon::start() {
        eprintln!("{error}");
        std::process::exit(1);
    }
    println!("Escuchando. Instálalo en Stremio: {}", playback::addon::manifest_url());
    let mut last = String::new();
    loop {
        let report = playback::addon::report();
        let raw = report.raw.unwrap_or_default();
        if raw != last {
            println!("{}\n{raw}", report.note.unwrap_or_default());
            last = raw;
        }
        std::thread::sleep(Duration::from_secs(1));
    }
}
