//! Fuentes específicas de Windows: controles multimedia del sistema (SMTC) y ventanas.

use crate::{Signal, SourceReport};
use windows::Media::Control::{
    GlobalSystemMediaTransportControlsSessionManager as SessionManager,
    GlobalSystemMediaTransportControlsSessionPlaybackStatus as PlaybackStatus,
};
use windows::Win32::Foundation::{CloseHandle, HWND, LPARAM};
use windows::Win32::System::Threading::{
    OpenProcess, PROCESS_NAME_WIN32, PROCESS_QUERY_LIMITED_INFORMATION, QueryFullProcessImageNameW,
};
use windows::Win32::System::WinRT::{RO_INIT_MULTITHREADED, RoInitialize};
use windows::Win32::UI::WindowsAndMessaging::{
    EnumWindows, GetWindowTextLengthW, GetWindowTextW, GetWindowThreadProcessId, IsWindowVisible,
};
use windows::core::{BOOL, PWSTR};

/// Ejecutables de reproductores (y navegadores, por Stremio Web) cuyas ventanas interesan.
const PLAYERS: &[&str] = &[
    "stremio.exe",
    "stremio-shell-ng.exe",
    "stremio-runtime.exe",
    "vlc.exe",
    "mpv.exe",
    "mpc-hc64.exe",
    "mpc-hc.exe",
    "mpc-be64.exe",
    "potplayermini64.exe",
    "potplayermini.exe",
    "chrome.exe",
    "msedge.exe",
    "firefox.exe",
    "brave.exe",
    "opera.exe",
];

/// Ticks de 100 ns de WinRT → milisegundos.
fn ticks_to_ms(ticks: i64) -> Option<u64> {
    (ticks > 0).then_some((ticks / 10_000) as u64)
}

pub fn media_sessions() -> SourceReport {
    // La API de WinRT necesita el hilo inicializado (no pasa nada si ya lo estaba).
    unsafe {
        let _ = RoInitialize(RO_INIT_MULTITHREADED);
    }
    match read_sessions() {
        Ok(items) => SourceReport::ok(items),
        Err(e) => SourceReport::failed(format!("No se han podido leer los controles multimedia: {e}")),
    }
}

fn read_sessions() -> windows::core::Result<Vec<Signal>> {
    let manager = SessionManager::RequestAsync()?.join()?;
    let sessions = manager.GetSessions()?;
    let mut items = Vec::new();
    for session in sessions {
        let app = session.SourceAppUserModelId().map(|s| s.to_string()).unwrap_or_default();
        let Ok(props) = session.TryGetMediaPropertiesAsync().and_then(|op| op.join()) else {
            continue;
        };
        let title = props.Title().map(|s| s.to_string()).unwrap_or_default();
        let artist = props.Artist().map(|s| s.to_string()).unwrap_or_default();
        let album = props.AlbumTitle().map(|s| s.to_string()).unwrap_or_default();
        let subtitle = [artist, album].into_iter().filter(|s| !s.is_empty()).collect::<Vec<_>>().join(" — ");
        let (position_ms, duration_ms) = match session.GetTimelineProperties() {
            Ok(t) => (
                t.Position().ok().and_then(|d| ticks_to_ms(d.Duration)),
                t.EndTime().ok().and_then(|d| ticks_to_ms(d.Duration)),
            ),
            Err(_) => (None, None),
        };
        let playing = session
            .GetPlaybackInfo()
            .and_then(|i| i.PlaybackStatus())
            .ok()
            .map(|s| s == PlaybackStatus::Playing);
        items.push(Signal {
            app,
            title,
            subtitle: (!subtitle.is_empty()).then_some(subtitle),
            position_ms,
            duration_ms,
            playing,
        });
    }
    Ok(items)
}

pub fn player_windows() -> SourceReport {
    let mut found: Vec<Signal> = Vec::new();
    unsafe {
        let _ = EnumWindows(Some(collect_window), LPARAM(&mut found as *mut Vec<Signal> as isize));
    }
    SourceReport::ok(found)
}

unsafe extern "system" fn collect_window(hwnd: HWND, lparam: LPARAM) -> BOOL {
    // SAFETY: `lparam` es el `&mut Vec<Signal>` que pasa `player_windows` y sigue vivo mientras
    // dura `EnumWindows`.
    let found = unsafe { &mut *(lparam.0 as *mut Vec<Signal>) };
    unsafe {
        if !IsWindowVisible(hwnd).as_bool() {
            return BOOL(1);
        }
        let len = GetWindowTextLengthW(hwnd);
        if len <= 0 {
            return BOOL(1);
        }
        let mut buf = vec![0u16; len as usize + 1];
        let copied = GetWindowTextW(hwnd, &mut buf);
        let title = String::from_utf16_lossy(&buf[..copied as usize]);

        let mut pid = 0u32;
        GetWindowThreadProcessId(hwnd, Some(&mut pid));
        let Some(exe) = process_name(pid) else {
            return BOOL(1);
        };
        if PLAYERS.contains(&exe.to_ascii_lowercase().as_str()) && !title.trim().is_empty() {
            found.push(Signal { app: exe, title, ..Default::default() });
        }
    }
    BOOL(1)
}

/// Nombre del ejecutable de un proceso ("stremio.exe").
fn process_name(pid: u32) -> Option<String> {
    unsafe {
        let handle = OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, false, pid).ok()?;
        let mut buf = [0u16; 1024];
        let mut size = buf.len() as u32;
        let result = QueryFullProcessImageNameW(handle, PROCESS_NAME_WIN32, PWSTR(buf.as_mut_ptr()), &mut size);
        let _ = CloseHandle(handle);
        result.ok()?;
        let path = String::from_utf16_lossy(&buf[..size as usize]);
        path.rsplit(['\\', '/']).next().map(str::to_string)
    }
}
