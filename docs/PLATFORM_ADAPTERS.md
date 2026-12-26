# Platform adapters

`src-tauri/src/desktop_integration/` keeps note behavior independent of desktop
window-system policy. The app detects the GTK display backend at runtime and
exposes the selected backend and its capabilities through
`get_desktop_capabilities` (also available from `src/api/windows.js`).

## X11

Pinned notes remain normal GTK windows. The adapter requests below-window
stacking, skip-taskbar/pager, and sticky-workspace hints. Float-above notes switch
to the above-window hint. The adapter does not use the EWMH desktop window type:
Mutter can route pointer input away from windows with that role. Native move and
resize gestures start directly from the note's title bar and resize handles.
The capability report does not claim a desktop layer: below-window stacking
cannot guarantee survival of every window manager's Show Desktop action.

## Wayland

Pinned notes remain ordinary xdg-toplevel windows. Tauri's user-initiated native
move and resize gestures are available, but the compositor controls whether they
are honored. Wayland does not provide portable global positioning, sticky
workspaces, or a desktop layer for ordinary toplevels. Position events are not
written to the database on Wayland, so placeholder coordinates cannot overwrite
saved geometry. The capability report marks these operations unavailable.

Windows and macOS currently use Tauri's always-on-top fallback; that is not a
desktop-pinned layer implementation.
