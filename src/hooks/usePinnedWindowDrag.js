import { useMemo } from 'react';
import { getCurrentWindow } from '@tauri-apps/api/window';

/**
 * Start OS-managed gestures for the pinned-note webview.
 * PinnedNoteWindow attaches these handlers to its title bar and resize edges;
 * Tauri forwards the request to the compositor/window manager, while
 * window_manager.rs persists the resulting Moved/Resized events.
 */
export function usePinnedWindowDrag(onError) {
  return useMemo(() => {
    const currentWindow = getCurrentWindow();
    const begin = (operation, ignoreControls = false) => ({
      onPointerDown(event) {
        if (event.button !== 0) return;
        // Header buttons must keep their click behavior instead of moving the window.
        if (ignoreControls && event.target.closest('button,input,textarea,a,[contenteditable="true"]')) return;
        // Start the native gesture on the original press; synthetic JS dragging
        // cannot reliably cross webview bounds or update OS window geometry.
        event.preventDefault();
        operation().catch((error) => onError?.(error));
      },
    });

    return {
      move: begin(() => currentWindow.startDragging(), true),
      resizeRight: begin(() => currentWindow.startResizeDragging('East')),
      resizeBottom: begin(() => currentWindow.startResizeDragging('South')),
      resizeCorner: begin(() => currentWindow.startResizeDragging('SouthEast')),
    };
  }, [onError]);
}
