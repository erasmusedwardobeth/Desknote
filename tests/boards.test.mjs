import test from 'node:test';
import assert from 'node:assert/strict';
import { filterNotes } from '../src/lib/boards.js';

test('tag filters compose with the selected board', () => {
  const notes = [
    { id: 1, due: '2026-11-10', tags: ['work'] },
    { id: 2, due: '2026-11-11', tags: ['home'] },
    { id: 3, due: '2026-11-10', tags: ['home'], completed: true },
  ];
  assert.deepEqual(filterNotes(notes, 'Daily', '2026-11-10', 'work').map((note) => note.id), [1]);
  assert.deepEqual(filterNotes(notes, 'Completed', '2026-11-10', 'home').map((note) => note.id), [3]);
});
