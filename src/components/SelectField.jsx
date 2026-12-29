import { FieldError } from './Feedback.jsx';

// options: [giá trị, tên]
export function SelectField({ label, value, onChange, options, error, disabled }) {
  return (
    <label>
      {label}
      <select value={value} onChange={(e) => onChange(e.target.value)} disabled={disabled} aria-invalid={Boolean(error)}>
        {options.map(([key, name]) => <option key={key} value={key}>{name}</option>)}
      </select>
      <FieldError text={error} />
    </label>
  );
}
