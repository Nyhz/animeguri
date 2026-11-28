//! Imprime lo que el lector de reproducción ve ahora mismo, en JSON.
//!
//! ```sh
//! cargo run --example snapshot                 # una vez
//! cargo run --example snapshot -- --watch      # cada 2 segundos
//! VLC_PASSWORD=secreto cargo run --example snapshot
//! ```

fn main() {
    let options = playback::Options { vlc_password: std::env::var("VLC_PASSWORD").ok(), vlc_port: None };
    let watch = std::env::args().any(|a| a == "--watch");
    loop {
        let snapshot = playback::snapshot(&options);
        println!("{}", serde_json::to_string_pretty(&snapshot).unwrap_or_default());
        if !watch {
            break;
        }
        std::thread::sleep(std::time::Duration::from_secs(2));
    }
}
