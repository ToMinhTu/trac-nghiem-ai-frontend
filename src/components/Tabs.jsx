// tabs: [mã, tên]
export function Tabs({ label, tabs, value, onChange }) {
  return (
    <div className="tabs" role="tablist" aria-label={label}>
      {tabs.map(([key, name]) => (
        <button type="button" role="tab" key={key} aria-selected={key === value} onClick={() => onChange(key)}>{name}</button>
      ))}
    </div>
  );
}
