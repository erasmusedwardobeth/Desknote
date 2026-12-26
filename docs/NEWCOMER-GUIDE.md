# Day-one guide to Desknote

This guide maps the files to the runtime flow. Read it alongside [the architecture overview](ARCHITECTURE.md), [the file map](FILE-MAP.md), and [development setup](DEVELOPMENT.md).

## Start here

| File | Job | Connects to |
| --- | --- | --- |
| `src/main.jsx` | Mounts the React application into the Tauri webview. | `src/App.jsx` |
| `src/App.jsx` | Chooses the main workspace or a pinned-note view from `?note=<id>`. | `Workspace.jsx`, `PinnedNoteWindow.jsx` |
| `src/components/workspace/Workspace.jsx` | Main editing surface; composes canvas, sidebar, panels, and workspace controls. | Hooks, workspace components, API wrappers |
| `src/hooks/` | Stateful behavior shared by components: loading, selection, view transforms, gestures, and keyboard input. | `src/lib/`, components |
| `src/lib/` | Pure transformations and rules that do not own UI or native windows. | Hooks and components |
| `src/api/` | Small JavaScript wrappers around Tauri `invoke` calls. | `src-tauri/src/commands/`, `window_manager.rs` |
| `src-tauri/src/lib.rs` | Builds the Tauri app, initializes shared state, restores pinned windows, and registers every callable command. | All Rust modules |
| `src-tauri/src/commands/` | Backend operations grouped by data domain. | `database.rs`, `models.rs` |
| `src-tauri/src/database.rs` | SQLite schema, migrations, and persistence queries. | Commands, `window_manager.rs` |
| `src-tauri/src/window_manager.rs` | Creates and manages native workspace and pinned-note windows. | `desktop_integration/`, React pinned view |
| `src-tauri/src/desktop_integration/` | Reports platform capabilities and applies OS-specific stacking behavior. | `window_manager.rs`, settings status UI |

## How a note travels through the app

1. `Workspace.jsx` and its child components display note data loaded by `useBoardData`.
2. UI actions call a wrapper in `src/api/`, which invokes a named Rust command.
3. `src-tauri/src/lib.rs` registers that command in `generate_handler!`; an unregistered command cannot be called from JavaScript.
4. The command validates the operation and uses `database.rs` with the shared `AppState` SQLite connection.
5. Data-changing commands emit `notes-changed`; `useBoardData` listens and reloads canonical records for each open webview.

The SQLite note is canonical. The workspace card and desktop window are two views of the same record, not separate copies.

## Pin, drag, resize, and restore flow

1. A workspace action calls `setNotePinned` in `src/api/windows.js`.
2. Tauri routes `set_note_pinned` to `window_manager::set_note_pinned`. It writes pin state, then creates the native window; if creation fails it rolls the DB state back.
3. `create_pinned_window` opens a webview at `index.html?note=<id>`. `App.jsx` sees that query parameter and renders `PinnedNoteWindow`.
4. `usePinnedWindowDrag` starts OS-managed drag or resize gestures on pointer-down. The OS owns the live gesture; the frontend does not synthesize pointer coordinates.
5. Tauri `Moved` and `Resized` events call `persist_desktop_geometry`, which stores desktop position and size separately from workspace canvas coordinates.
6. At next launch, `lib.rs` queries pinned notes and calls `create_pinned_window` for each one.

Linux behavior is selected by `desktop_integration::prepare_backend` after GTK initializes. The shared adapter exposes capabilities; `x11.rs` and `wayland.rs` implement the platform-specific policy. Wayland cannot provide portable global window coordinates, so position persistence is intentionally skipped there.

### Pinning file map

| Responsibility | Files |
| --- | --- |
| Pin entry points and command registration | `src/api/windows.js`, calling UI in `src/components/`, `src-tauri/src/lib.rs` |
| Pinned window rendering and controls | `src/App.jsx`, `src/components/pinned/PinnedNoteWindow.jsx`, `src/components/pinned/PinnedChecklist.jsx` |
| Native drag and resize gesture start | `src/hooks/usePinnedWindowDrag.js`, `src/styles/pinned-interaction.css` |
| Native window create, close, events, geometry persistence | `src-tauri/src/window_manager.rs` |
| Platform detection, stacking, and capability report | `src-tauri/src/desktop_integration/mod.rs`, `x11.rs`, `wayland.rs` |
| Persisted note pin and geometry fields | `src-tauri/src/models.rs`, `src-tauri/src/database.rs` |
| Visible window styles | `src/styles/pinned.css`, `src/styles/pinned-interaction.css` |
| Capability status in settings | `src/components/settings/DesktopIntegrationStatus.jsx`, `src/api/windows.js`, `src-tauri/src/desktop_integration/mod.rs` |

## When changing a feature

- Add or change frontend-to-Rust calls in both places: the wrapper under `src/api/` and registration in `src-tauri/src/lib.rs`.
- Keep persisted data shape changes in `models.rs` and add a forward-only SQLite migration in `database.rs`.
- Keep window-system behavior behind `desktop_integration/`; do not assume Wayland provides X11-style positioning or desktop-layer control.
- Keep shared business rules in `src/lib/` where they can be understood independently of component rendering.
- Follow the caller chain from the UI component to its hook/API wrapper, then to the Rust command and persistence or native-window module before editing a behavior.
