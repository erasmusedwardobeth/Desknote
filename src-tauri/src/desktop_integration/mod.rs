//! Capability-based boundary between note behavior and native window systems.

use serde::Serialize;
#[cfg(target_os = "linux")]
use std::sync::OnceLock;
use tauri::WebviewWindow;

#[cfg(target_os = "linux")]
mod wayland;
#[cfg(target_os = "linux")]
mod x11;

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DesktopCapabilities {
    pub backend: &'static str,
    pub native_drag: bool,
    pub native_resize: bool,
    pub global_position: bool,
    pub desktop_layer: bool,
    pub sticky_workspaces: bool,
    pub stacking_requests: bool,
}

trait DesktopAdapter {
    /// Advertise what this backend can actually report to the UI and callers.
    fn capabilities(&self) -> DesktopCapabilities;
    /// Apply stacking policy without leaking platform-specific GTK calls upward.
    fn apply(&self, window: &WebviewWindow, float_above: bool) -> Result<(), String>;
}

#[cfg(target_os = "linux")]
struct LinuxAdapter;

#[cfg(target_os = "linux")]
#[derive(Clone, Copy)]
enum LinuxBackend {
    X11,
    Wayland,
    Unknown,
}

#[cfg(target_os = "linux")]
static ACTIVE_BACKEND: OnceLock<LinuxBackend> = OnceLock::new();

#[cfg(target_os = "linux")]
fn linux_backend() -> LinuxBackend {
    ACTIVE_BACKEND
        .get()
        .copied()
        .unwrap_or(LinuxBackend::Unknown)
}

#[cfg(target_os = "linux")]
impl DesktopAdapter for LinuxAdapter {
    fn capabilities(&self) -> DesktopCapabilities {
        match linux_backend() {
            LinuxBackend::Wayland => wayland::capabilities(),
            LinuxBackend::X11 => x11::capabilities(),
            LinuxBackend::Unknown => DesktopCapabilities {
                backend: "unknown",
                native_drag: false,
                native_resize: false,
                global_position: false,
                desktop_layer: false,
                sticky_workspaces: false,
                stacking_requests: false,
            },
        }
    }

    fn apply(&self, window: &WebviewWindow, float_above: bool) -> Result<(), String> {
        match linux_backend() {
            LinuxBackend::Wayland => wayland::apply(window, float_above),
            LinuxBackend::X11 => x11::apply(window, float_above),
            LinuxBackend::Unknown => window
                .set_always_on_top(float_above)
                .map_err(|error| error.to_string()),
        }
    }
}

#[cfg(not(target_os = "linux"))]
struct NativeAdapter;

#[cfg(not(target_os = "linux"))]
impl DesktopAdapter for NativeAdapter {
    fn capabilities(&self) -> DesktopCapabilities {
        DesktopCapabilities {
            backend: std::env::consts::OS,
            native_drag: true,
            native_resize: true,
            global_position: true,
            desktop_layer: false,
            sticky_workspaces: false,
            stacking_requests: true,
        }
    }
    fn apply(&self, window: &WebviewWindow, float_above: bool) -> Result<(), String> {
        window
            .set_always_on_top(float_above)
            .map_err(|error| error.to_string())
    }
}

fn adapter() -> impl DesktopAdapter {
    // Keep call sites platform-neutral: Linux selects the detected runtime backend;
    // other targets use Tauri's native always-on-top support.
    #[cfg(target_os = "linux")]
    {
        LinuxAdapter
    }
    #[cfg(not(target_os = "linux"))]
    {
        NativeAdapter
    }
}

/// Detect GDK's selected backend once on the main thread, after the app has
/// initialized GTK. Capability queries and window commands then use this cache.
#[cfg(target_os = "linux")]
pub fn prepare_backend() {
    // Detection happens once after GTK initialization; querying GDK earlier can
    // return no display and incorrectly report the backend as unknown.
    let detected = if wayland::is_active() {
        LinuxBackend::Wayland
    } else if x11::is_active() {
        LinuxBackend::X11
    } else {
        LinuxBackend::Unknown
    };
    let _ = ACTIVE_BACKEND.set(detected);
}

#[cfg(not(target_os = "linux"))]
pub fn prepare_backend() {}
pub fn capabilities() -> DesktopCapabilities {
    adapter().capabilities()
}
pub fn apply(window: &WebviewWindow, float_above: bool) -> Result<(), String> {
    adapter().apply(window, float_above)
}
#[tauri::command]
pub fn get_desktop_capabilities() -> DesktopCapabilities {
    capabilities()
}
