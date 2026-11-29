//! Tamaño y posición de la ventana principal.
//!
//! La primera vez se abre centrada y ocupando buena parte de la pantalla; a partir de ahí,
//! `tauri-plugin-window-state` recuerda dónde y cómo la dejó el usuario. La ventana nace
//! oculta (`visible: false` en `tauri.conf.json`) para que no se vea el salto de tamaño.

use tauri::{App, Manager, PhysicalPosition, PhysicalSize};
use tauri_plugin_window_state::{DEFAULT_FILENAME, StateFlags};

/// Fracción del área útil de la pantalla que ocupa la ventana en la primera apertura.
const FIRST_LAUNCH_FRACTION: f64 = 0.6;

/// Lo que recuerda el plugin. La visibilidad no: la ventana se muestra siempre aquí.
pub fn state_flags() -> StateFlags {
    StateFlags::all() - StateFlags::VISIBLE
}

pub fn setup(app: &App) -> tauri::Result<()> {
    let Some(window) = app.get_webview_window("main") else {
        return Ok(());
    };

    // El plugin solo escribe el fichero al cerrar la app: si no existe, es la primera vez.
    let remembered = app.path().app_config_dir()?.join(DEFAULT_FILENAME).exists();
    if !remembered {
        if let Some(monitor) = window.current_monitor()?.or(window.primary_monitor()?) {
            let area = monitor.work_area();
            let scale = monitor.scale_factor();
            let min = PhysicalSize::new(960.0 * scale, 600.0 * scale);
            let width = (area.size.width as f64 * FIRST_LAUNCH_FRACTION).max(min.width);
            let height = (area.size.height as f64 * FIRST_LAUNCH_FRACTION).max(min.height);
            let width = width.min(area.size.width as f64);
            let height = height.min(area.size.height as f64);
            window.set_size(PhysicalSize::new(width as u32, height as u32))?;
            window.set_position(PhysicalPosition::new(
                area.position.x + ((area.size.width as f64 - width) / 2.0) as i32,
                area.position.y + ((area.size.height as f64 - height) / 2.0) as i32,
            ))?;
        } else {
            window.center()?;
        }
    }

    window.show()?;
    window.set_focus()?;
    Ok(())
}
