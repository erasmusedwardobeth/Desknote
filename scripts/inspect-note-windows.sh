#!/usr/bin/env bash
# inspect-note-windows.sh — records what the window manager actually sees for Desknote windows.
# Read-only: it changes nothing. Run it while `npm run tauri dev` is running.
#
#   scripts/inspect-note-windows.sh <label>          e.g.  after-pin, after-super-d, after-arrange, after-unpin
#
# Output goes to the screen and to  ~/desknote-wm-logs/<time>-<label>.txt
# Send me the files for the states listed in docs/PINNING-DIAGNOSIS.md ("Evidence needed").
set -u
label="${1:-snapshot}"
dir="$HOME/desknote-wm-logs"; mkdir -p "$dir"
out="$dir/$(date +%H%M%S)-$label.txt"

{
echo "=== $label  ($(date))"
echo "--- session"
echo "XDG_SESSION_TYPE=${XDG_SESSION_TYPE:-}  XDG_CURRENT_DESKTOP=${XDG_CURRENT_DESKTOP:-}"
echo "WAYLAND_DISPLAY=${WAYLAND_DISPLAY:-}  DISPLAY=${DISPLAY:-}  GDK_BACKEND=${GDK_BACKEND:-}"
echo "DESKNOTE_* env of this shell: $(env | grep '^DESKNOTE_' | tr '\n' ' ')"
echo "--- window manager (X11/XWayland side)"
check=$(xprop -root _NET_SUPPORTING_WM_CHECK 2>/dev/null | grep -o '0x[0-9a-f]*' | head -1)
echo "WM check window: ${check:-none}"
[ -n "${check:-}" ] && xprop -id "$check" _NET_WM_NAME 2>/dev/null
xprop -root _NET_SHOWING_DESKTOP _NET_CURRENT_DESKTOP _NET_NUMBER_OF_DESKTOPS 2>/dev/null
echo "--- Wayland protocols (is layer-shell offered?)"
if command -v wayland-info >/dev/null 2>&1; then
  wayland-info 2>&1 | grep -iE "layer_shell|xdg_wm_base|ext_session_lock|gtk_shell" || echo "wayland-info ran: no layer_shell/xdg_wm_base lines matched"
else
  echo "wayland-info NOT INSTALLED (sudo apt install wayland-utils) - layer-shell support is UNKNOWN"
fi
echo "--- stacking order, bottom -> top (window ids)"
xprop -root _NET_CLIENT_LIST_STACKING 2>/dev/null
echo "--- Desknote windows"
pid=$(pgrep -f 'target/(debug|release)/desknote' | head -1)
[ -z "$pid" ] && pid=$(pgrep -x desknote | head -1)
echo "desknote pid: ${pid:-NOT FOUND}"
ids=$(wmctrl -lp 2>/dev/null | awk -v p="${pid:-0}" '$3==p {print $1}')
if [ -z "$ids" ]; then echo "(no Desknote windows listed by wmctrl; hidden/minimized windows may not appear)"; fi
for id in $ids; do
  echo; echo "### window $id"
  xprop -id "$id" WM_NAME _NET_WM_WINDOW_TYPE _NET_WM_STATE _NET_WM_DESKTOP _NET_FRAME_EXTENTS WM_HINTS WM_NORMAL_HINTS 2>/dev/null
  xwininfo -id "$id" 2>/dev/null | grep -E "Absolute upper-left|Width|Height|Map State"
done
} 2>&1 | tee "$out"
echo; echo "Saved to $out"
