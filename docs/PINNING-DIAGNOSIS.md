# Pinned note behavior

Pinned-note movement and resizing use Tauri's native window-manager gestures.
The title bar starts `startDragging()`, and the right, bottom, and corner handles
start `startResizeDragging()`. The gesture starts on the original pointer press;
the frontend does not poll pointer movement or send repeated geometry updates.

On Linux, the desktop adapter is selected from GTK's active display backend.
X11 uses a normal window role with below/above, skip-taskbar/pager, and sticky
workspace hints. The EWMH `DESKTOP` type is intentionally not used because it can
divert pointer input on Mutter. Below-window stacking cannot guarantee survival
of every Show Desktop action, and the capability report says so. Wayland uses an
ordinary toplevel and cannot promise global positioning, sticky workspaces, or
desktop-layer placement.

Position and size events persist desktop geometry where the backend provides
global coordinates. Unpinning saves the note first, then clears its pinned state
and closes the native window; Rust restores the prior pin flag if closing fails.

Automated checks cover the frontend and Rust compilation. Native gestures,
Show Desktop behavior, and restart restoration still need validation on each
target compositor; capability reporting describes requests, not guarantees.
