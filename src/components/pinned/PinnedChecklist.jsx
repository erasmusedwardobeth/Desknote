function TaskRows({ items, style, parentPath, onToggle }) {
  const ListTag = style === 'numbers' ? 'ol' : 'ul';
  return (
    <ListTag className={`pinned-checklist task-style-${style}`}>
      {items.map((item, index) => {
        const label = item.text || `Task ${index + 1}`;
        const taskPath = [...parentPath, index];
        return (
          <li className={`pinned-task-item ${item.done ? 'done' : ''}`} key={taskPath.join('-')}>
            <div className="pinned-task-row">
              {style === 'checkbox' && (
                <input type="checkbox" checked={item.done} aria-label={`${item.done ? 'Reopen' : 'Complete'} ${label}`}
                  onChange={(event) => onToggle(parentPath, index, event.target.checked)} />
              )}
              {style === 'radio' && (
                <input type="radio" name={`pinned-tasks-${parentPath.join('-') || 'root'}`} checked={item.done}
                  aria-label={`Select ${label}`} onChange={() => onToggle(parentPath, index, true)} />
              )}
              {(style === 'bullets' || style === 'numbers') && (
                <button type="button" className="pinned-task-marker"
                  aria-label={`${item.done ? 'Reopen' : 'Complete'} ${label}`}
                  onClick={() => onToggle(parentPath, index, !item.done)}>
                  {style === 'numbers' ? `${index + 1}.` : '•'}
                </button>
              )}
              <span>{item.text}</span>
            </div>
            {item.children?.length > 0 && <TaskRows items={item.children} style={style} parentPath={taskPath} onToggle={onToggle} />}
          </li>
        );
      })}
    </ListTag>
  );
}

export default function PinnedChecklist({ taskList, onToggle }) {
  if (!taskList.items.length) return null;
  return <TaskRows items={taskList.items} style={taskList.style} parentPath={[]} onToggle={onToggle} />;
}
