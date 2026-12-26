import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeTags,
  parseTaskList,
  serializeTaskList,
  setTaskDoneAtPath,
  updateTaskListAtPath,
} from '../src/lib/noteUtils.js';

test('legacy checklist arrays load as checkbox tasks with nested children defaults', () => {
  assert.deepEqual(parseTaskList('[{"text":"Pay rent","done":false}]'), {
    style: 'checkbox',
    items: [{ text: 'Pay rent', done: false, children: [] }],
  });
});

test('task list style and nested items round-trip through the existing JSON column', () => {
  const original = {
    style: 'numbers',
    items: [{ text: 'Plan trip', done: false, children: [{ text: 'Book ticket', done: true }] }],
  };
  assert.deepEqual(parseTaskList(serializeTaskList(original)), {
    style: 'numbers',
    items: [{
      text: 'Plan trip', done: false,
      children: [{ text: 'Book ticket', done: true, children: [] }],
    }],
  });
});

test('malformed task data becomes an empty, safe checkbox list', () => {
  assert.deepEqual(parseTaskList('{bad json'), { style: 'checkbox', items: [] });
  assert.deepEqual(parseTaskList('{"style":"unknown","items":[]}'), { style: 'checkbox', items: [] });
});

test('nested edits target the requested parent task', () => {
  const list = parseTaskList('[{"text":"Pack","done":false,"children":[]}]');
  const updated = updateTaskListAtPath(list, [0], (children) => [...children, { text: 'Charger', done: false, children: [] }]);
  assert.equal(updated.items[0].children[0].text, 'Charger');
  assert.equal(updated.items.length, 1);
});

test('radio task style keeps one selected sibling at each nesting level', () => {
  const list = { style: 'radio', items: [{ text: 'A', done: true }, { text: 'B', done: false }] };
  const updated = setTaskDoneAtPath(list, [], 1, true);
  assert.deepEqual(updated.items.map((item) => item.done), [false, true]);
});

test('category labels are trimmed, unique, bounded and case-insensitive', () => {
  assert.deepEqual(normalizeTags(' Work, errands,work, , home chores '), ['Work', 'errands', 'home chores']);
});
