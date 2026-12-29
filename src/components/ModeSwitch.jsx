import { MODE } from '../labels.js';

export function ModeSwitch({ mode, onChange }) {
  return (
    <div className="mode-switch" role="group" aria-label="Chế độ">
      {Object.entries(MODE).map(([key, label]) => (
        <button type="button" key={key} aria-pressed={mode === key} onClick={() => onChange(key)}>{label}</button>
      ))}
    </div>
  );
}
