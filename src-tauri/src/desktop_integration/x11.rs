use super::DesktopCapabilities;
use gtk::prelude::GtkWindowExt;
use tauri::WebviewWindow;

pub fn is_active() -> bool {
    gtk::gdk::Display::default()
        .map(|display| gtk::prelude::DisplayExtManual::backend(&display).is_x11())
        .unwrap_or(false)
}

pub fn capabilities() -> DesktopCapabilities {
    DesktopCapabilities {
        backend: "x11",
        native_drag: true,
        native_resize: true,
        // keep-below does not guarantee survival of a window manager's Show Desktop action.
        global_position: true,
        desktop_layer: false,
        sticky_workspaces: true,
        stacking_requests: true,
    }
}

pub fn apply(window: &WebviewWindow, float_above: bool) -> Result<(), String> {
    let target = window.clone();
    window
        .run_on_main_thread(move || {
            let Ok(native) = target.gtk_window() else {
                return;
            };
            // Mutter may route input on DESKTOP-type windows away from the webview.
            // Keep notes normal and request the below/above layer instead.
            native.set_type_hint(gtk::gdk::WindowTypeHint::Normal);
            if float_above {
                native.set_keep_below(false);
                native.set_keep_above(true);
            } else {
                native.set_keep_above(false);
                native.set_keep_below(true);
            }
            native.set_skip_taskbar_hint(true);
            native.set_skip_pager_hint(true);
            native.stick();
        })
        .map_err(|error| error.to_string())
}
