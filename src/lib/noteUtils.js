/**
 * noteUtils.js — helpers about the shape of a note. Pure functions.
 *
 * IMPORTANT: the object returned by defaultNote() must match the Rust struct
 * `Note` in src-tauri/src/models.rs (camelCase here ↔ snake_case there).
 * Add a field in BOTH places or saving will fail.
 */
import { NOTE_COLORS } from './constants.js';

/** A brand-new, unsaved note. `index` staggers its position and picks its color. */
export const defaultNote = (index = 0) => ({
  id: null, title: '', body: '',
  tags: [],
  noteType: 'sticky',
  x: 100 + (index % 4) * 40, y: 100 + (index % 3) * 40,
  w: 250, h: 210,
  color: NOTE_COLORS[index % NOTE_COLORS.length],
  pinned: false, due: null, recurrence: null,
  checklist: '[]', formatting: '{}', groupId: null,
  created: null, updated: null, reminderAt: null, reminderSent: false,
  alwaysOnTop: false, // false = a pinned note sits on the desktop layer; true = floats above windows
});

/** Split comma-separated input into stable, unique, bounded category labels. */
export const normalizeTags = (value) => {
  const source = Array.isArray(value) ? value : String(value || '').split(',');
  const seen = new Set();
  return source.map((tag) => String(tag).trim().replace(/\s+/g, ' ').slice(0, 32))
    .filter((tag) => tag && !seen.has(tag.toLocaleLowerCase()) && seen.add(tag.toLocaleLowerCase()))
    .slice(0, 20);
};

/** Removes HTML tags and extra whitespace — used for plain-text previews. */
export const stripTags = (value = '') => String(value).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

export const TASK_LIST_STYLES = [
  { value: 'checkbox', label: 'Checkboxes' },
  { value: 'radio', label: 'Radio buttons' },
  { value: 'bullets', label: 'Bullets (unordered)' },
  { value: 'numbers', label: 'Numbers (ordered)' },
];

const taskStyleValues = new Set(TASK_LIST_STYLES.map(({ value }) => value));
const MAX_TASK_ITEMS = 500;
const MAX_TASK_DEPTH = 12;

export const newTask = (text = 'New task') => ({ text, done: false, children: [] });

const normalizeTasks = (items, depth = 0) => {
  if (!Array.isArray(items) || depth > MAX_TASK_DEPTH) return [];
  return items.slice(0, MAX_TASK_ITEMS).map((item) => ({
    text: typeof item?.text === 'string' ? item.text : '',
    done: Boolean(item?.done),
    children: normalizeTasks(item?.children, depth + 1),
  }));
};

/** Reads both the legacy checklist array and the current nested/style-aware task-list shape. */
export const parseTaskList = (json) => {
  try {
    const value = JSON.parse(json || '[]');
    const isLegacyList = Array.isArray(value);
    const items = isLegacyList ? value : value?.items;
    const style = !isLegacyList && taskStyleValues.has(value?.style) ? value.style : 'checkbox';
    return { style, items: normalizeTasks(items) };
  } catch {
    return { style: 'checkbox', items: [] };
  }
};

export const serializeTaskList = (taskList) => JSON.stringify({
  style: taskStyleValues.has(taskList?.style) ? taskList.style : 'checkbox',
  items: normalizeTasks(taskList?.items),
});

/** Legacy helper retained for callers that only need the rows. */
export const parseChecklist = (json) => parseTaskList(json).items;

/** Apply a change to the child list at parentPath, where [] addresses the root list. */
export const updateTaskListAtPath = (taskList, parentPath, updateSiblings) => {
  const update = (items, path) => {
    if (!path.length) return updateSiblings(items);
    const [index, ...rest] = path;
    return items.map((item, current) => current === index
      ? { ...item, children: update(item.children || [], rest) }
      : item);
  };
  return { ...taskList, items: update(taskList.items || [], parentPath) };
};

/** Checkbox and marker lists toggle independently; radio lists keep one selection per level. */
export const setTaskDoneAtPath = (taskList, parentPath, index, done) => updateTaskListAtPath(
  taskList,
  parentPath,
  (items) => items.map((item, current) => ({
    ...item,
    done: taskList.style === 'radio' ? (done && current === index) : (current === index ? done : item.done),
  })),
);
