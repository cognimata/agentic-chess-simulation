const OPTIONS = [
  { label: '1 min', value: 60 },
  { label: '3 min', value: 180 },
  { label: '5 min', value: 300 },
];

interface Props {
  value: number;
  onChange: (seconds: number) => void;
  disabled: boolean;
}

export function TimeDurationSelector({ value, onChange, disabled }: Props) {
  return (
    <div className="time-selector">
      <span className="time-selector-label">⏱ Time per player</span>
      <div className="time-btn-group">
        {OPTIONS.map((opt) => (
          <button
            key={opt.value}
            className={`time-btn${value === opt.value ? ' active' : ''}`}
            onClick={() => onChange(opt.value)}
            disabled={disabled}
            type="button"
          >
            {opt.label}
          </button>
        ))}
      </div>
    </div>
  );
}
