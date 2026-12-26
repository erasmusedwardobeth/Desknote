import { normalizeTags } from '../../lib/noteUtils.js';

/** Compact comma-separated editor; tags are stored as an array on the shared note model. */
export default function TagEditor({ value = [], onChange, label = 'Tags' }) {
  return (
    <label className="tag-editor">
      <span>{label}</span>
      <input
        aria-label={label}
        value={normalizeTags(value).join(', ')}
        placeholder="Add categories, separated by commas"
        maxLength={660}
        onChange={(event) => onChange(normalizeTags(event.target.value))}
      />
    </label>
  );
}
