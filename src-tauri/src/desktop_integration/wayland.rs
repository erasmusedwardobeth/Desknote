use super::DesktopCapabilities;
use gtk::prelude::DisplayExtManual;
use tauri::WebviewWindow;

pub fn is_active() -> bool {
    gtk::gdk::Display::default()
        .map(|display| display.backend().is_wayland())
        .unwrap_or(false)
}

pub fn capabilities() -> DesktopCapabilities {
    DesktopCapabilities {
        backend: "wayland",
        native_drag: true,
        native_resize: true,
        global_position: false,
        desktop_layer: false,
        sticky_workspaces: false,
        stacking_requests: true,
    }
}

pub fn apply(window: &WebviewWindow, float_above: bool) -> Result<(), String> {
    // Compositors decide whether to honor this request. Wayland has no portable
    // global positioning or desktop-layer API for ordinary toplevels.
    window
        .set_always_on_top(float_above)
        .map_err(|error| error.to_string())
}
