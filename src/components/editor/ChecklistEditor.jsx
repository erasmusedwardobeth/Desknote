import { newTask, TASK_LIST_STYLES, updateTaskListAtPath } from '../../lib/noteUtils.js';

function TaskRows({ taskList, parentPath, onChange }) {
  const items = parentPath.length
    ? parentPath.reduce((siblings, index) => siblings[index]?.children || [], taskList.items)
    : taskList.items;
  const ListTag = taskList.style === 'numbers' ? 'ol' : 'ul';

  const update = (index, changes) => onChange(updateTaskListAtPath(taskList, parentPath,
    (siblings) => siblings.map((item, current) => current === index ? { ...item, ...changes } : item)));
  const add = (index) => onChange(updateTaskListAtPath(taskList, [...parentPath, index],
    (children) => [...children, newTask('Subtask')]));
  const remove = (index) => onChange(updateTaskListAtPath(taskList, parentPath,
    (siblings) => siblings.filter((_, current) => current !== index)));

  return (
    <ListTag className={`task-editor-list task-style-${taskList.style}`}>
      {items.map((item, index) => {
        const marker = taskList.style === 'numbers' ? `${index + 1}.`
          : taskList.style === 'bullets' ? '•' : null;
        return (
          <li className={`task-editor-item ${item.done ? 'is-done' : ''}`} key={`${parentPath.join('.')}-${index}`}>
            <div className="task-editor-row">
              {taskList.style === 'checkbox' && (
                <input type="checkbox" checked={item.done} aria-label={`${item.done ? 'Reopen' : 'Complete'} task ${index + 1}`}
                  onChange={(event) => update(index, { done: event.target.checked })} />
              )}
              {taskList.style === 'radio' && (
                <input type="radio" name={`task-radio-${parentPath.join('-') || 'root'}`} checked={item.done}
                  aria-label={`Select task ${index + 1}`} onChange={() => onChange(updateTaskListAtPath(taskList, parentPath,
                    (siblings) => siblings.map((entry, current) => ({ ...entry, done: current === index }))))} />
              )}
              {marker && (
                <button type="button" className="task-marker" aria-label={`${item.done ? 'Reopen' : 'Complete'} task ${index + 1}`}
                  onClick={() => update(index, { done: !item.done })}>{marker}</button>
              )}
              <input className="check-text-input" aria-label={`Task ${index + 1} text`}
                value={item.text} maxLength={240} placeholder="What needs to get done?"
                onChange={(event) => update(index, { text: event.target.value })} />
              <button type="button" className="task-subtask" aria-label={`Add a subtask to ${item.text || `task ${index + 1}`}`}
                onClick={() => add(index)}>＋ Subtask</button>
              <button type="button" aria-label={`Remove task ${index + 1}`} onClick={() => remove(index)}>×</button>
            </div>
            {item.children.length > 0 && <TaskRows taskList={taskList} parentPath={[...parentPath, index]} onChange={onChange} />}
          </li>
        );
      })}
    </ListTag>
  );
}

export default function ChecklistEditor({ taskList, onChange, compact = false }) {
  return (
    <section className={`check-section task-list-editor ${compact ? 'is-compact' : ''}`}>
      <div className="task-list-toolbar">
        <label className="section-label" htmlFor="task-list-style">TASKS</label>
        <select id="task-list-style" aria-label="Task list style" value={taskList.style}
          onChange={(event) => onChange({ ...taskList, style: event.target.value })}>
          {TASK_LIST_STYLES.map((style) => <option key={style.value} value={style.value}>{style.label}</option>)}
        </select>
        <button type="button" className="add-task" onClick={() => onChange({ ...taskList, items: [...taskList.items, newTask()] })}>＋ Add task</button>
      </div>
      <TaskRows taskList={taskList} parentPath={[]} onChange={onChange} />
      {taskList.items.length === 0 && <p className="empty-task-list">Add the first thing you need to remember.</p>}
    </section>
  );
}
