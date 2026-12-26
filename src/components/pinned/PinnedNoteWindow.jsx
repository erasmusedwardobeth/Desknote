/**
 * <PinnedNoteWindow> — what a pinned note shows on your desktop.
 * This is the whole content of the small borderless window the Rust side opens
 * (src-tauri/src/window_manager.rs → create_pinned_window).
 *
 * The title bar and resize edges start native window-manager gestures directly.
 *
 * UNPINNING: the pin icon asks "Unpin?" with <InlineConfirm> inside this window, because a
 * native dialog opened from a desktop-layer window can be hidden behind other windows.
 *
 * Prop: noteId — which note this window shows.
 */
import { useEffect, useMemo, useState } from 'react';
import { completeNote, deleteNote, saveNote } from '../../api/notes.js';
import { setNotePinned, setNoteTitle, showWorkspace, toggleAlwaysOnTop, unpinNote } from '../../api/windows.js';
import { useBoardData } from '../../hooks/useBoardData.js';
import { usePinnedWindowDrag } from '../../hooks/usePinnedWindowDrag.js';
import { nextOccurrence } from '../../lib/dates.js';
import { parseTaskList, serializeTaskList, setTaskDoneAtPath, stripTags } from '../../lib/noteUtils.js';
import NoteEditor from '../editor/NoteEditor.jsx';
import InlineConfirm from '../ui/InlineConfirm.jsx';
import PinIcon from '../ui/PinIcon.jsx';
import PopupMenu from '../ui/PopupMenu.jsx';
import Toast from '../ui/Toast.jsx';
import PinnedChecklist from './PinnedChecklist.jsx';
import '../../styles/pinned-interaction.css';

export default function PinnedNoteWindow({ noteId }) {
  const { notes, regions, error, reload } = useBoardData();
  const [menuOpen, setMenuOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [confirmingUnpin, setConfirmingUnpin] = useState(false);
  const [toast, setToast] = useState('');
  const drag = usePinnedWindowDrag((error) => setToast(`Could not move or resize the note: ${error}`));

  const note = notes.find((item) => item.id === noteId);
  const taskList = useMemo(() => parseTaskList(note?.checklist), [note?.checklist]);

  // Keep the OS window title equal to the note title.
  useEffect(() => {
    if (note) setNoteTitle(noteId, note.title || 'Desknote note').catch(() => {});
  }, [note, noteId]);

  const save = async (draft) => {
    try {
      const saved = await saveNote(draft);
      await reload();
      setEditing(false);
      return saved;
    } catch (cause) { setToast(`Could not save: ${cause}`); return null; }
  };

  /** Save any latest editor content, then atomically clear pin state and close this window. */
  const unpin = async (draft = note) => {
    try {
      await saveNote({ ...draft, pinned: true }); // preserve edits without exposing a false pin state
      await setNotePinned(noteId, false);         // clears state and closes this window together
    } catch (cause) { setToast(`Could not unpin: ${cause}`); setConfirmingUnpin(false); }
  };

  const toggleTaskItem = async (parentPath, index, done) => {
    const updated = setTaskDoneAtPath(taskList, parentPath, index, done);
    await save({ ...note, checklist: serializeTaskList(updated) });
  };

  /** "Mark complete" from the editor. */
  const complete = async (draft) => {
    if (draft.completed) { await save({ ...draft, completed: false }); return; }
    try {
      const nextDue = draft.recurrence && draft.due ? nextOccurrence(draft.due, draft.recurrence) : null;
      const repeated = await completeNote(draft, nextDue);
      await reload();
      setEditing(false);
      setToast(repeated ? 'Completed; next occurrence created.' : 'Moved to Completed.');
    } catch (cause) { setToast(`Could not complete task: ${cause}`); }
  };

  const remove = async () => {
    await deleteNote(noteId);
    await unpinNote(noteId);
  };

  if (!note) return <div className="pinned-note-window"><div className="pinned-note-loading">{error || 'Loading note…'}</div></div>;

  if (editing) {
    return (
      <div className="pinned-note-window">
        <NoteEditor note={note} regions={regions} onCancel={() => setEditing(false)} onSave={save} onDelete={remove} onPin={unpin} onComplete={complete} onNotify={setToast} />
        <Toast message={toast} />
      </div>
    );
  }

  const groupTitle = regions.find((item) => item.id === note.groupId)?.title;

  return (
    <article className={`pinned-note-window note-type-${note.noteType || 'sticky'}`} style={{ background: note.color }}>
      <header className="pinned-note-header" {...drag.move}>
        <span className="pinned-note-title">{note.title || 'Untitled'}</span>
        <button
          className="pin-toggle" title="Pinned to desktop — click to unpin" aria-label="Unpin from desktop"
          onClick={() => { setMenuOpen(false); setConfirmingUnpin(true); }}
        ><PinIcon /></button>
        <button className="note-ellipsis" aria-label="Note actions" onClick={() => setMenuOpen((value) => !value)}>⋯</button>
      </header>
      <div className={`pinned-note-body ${note.noteType === 'task-list' ? 'is-task-list' : ''}`}>
        {note.noteType === 'task-list' ? (
          <>
            <PinnedChecklist taskList={taskList} onToggle={toggleTaskItem} />
            {note.body && <p className="pinned-note-description task-subtitle">{stripTags(note.body)}</p>}
          </>
        ) : (
          <>
            {note.body && <p className="pinned-note-description">{stripTags(note.body)}</p>}
            <PinnedChecklist taskList={taskList} onToggle={toggleTaskItem} />
          </>
        )}
      </div>
      <footer className="pinned-note-footer">
        {note.due && <span>◷ {note.due}</span>}
        {note.reminderAt && <span>⏰ {new Date(note.reminderAt).toLocaleString(undefined, { dateStyle: 'short', timeStyle: 'short' })}</span>}
        {groupTitle && <span>↗ {groupTitle}</span>}
        {note.completed && <span>Completed</span>}
      </footer>
      {menuOpen && (
        <PopupMenu className="pinned-note-menu" stopPointer={false} items={[
          { label: 'Open workspace', onClick: () => showWorkspace().catch((cause) => setToast(String(cause))) },
          { label: 'Edit note', onClick: () => { setMenuOpen(false); setEditing(true); } },
          { label: 'Unpin from desktop', onClick: () => { setMenuOpen(false); setConfirmingUnpin(true); } },
          {
            label: note.alwaysOnTop ? 'Sit on the desktop layer' : 'Float above windows',
            onClick: async () => { try { await toggleAlwaysOnTop(noteId); await reload(); } catch (cause) { setToast(String(cause)); } },
          },
        ]} />
      )}
      <div className="pinned-resize right" {...drag.resizeRight} aria-label="Resize note width" />
      <div className="pinned-resize bottom" {...drag.resizeBottom} aria-label="Resize note height" />
      <div className="pinned-resize corner" {...drag.resizeCorner} aria-label="Resize note" />
      {confirmingUnpin && (
        <InlineConfirm
          message={`Unpin “${note.title || 'Untitled'}” from the desktop?`}
          confirmLabel="Unpin" onCancel={() => setConfirmingUnpin(false)} onConfirm={() => unpin(note)}
        />
      )}
      <Toast message={toast} inline />
    </article>
  );
}
