import type { ModelInfo, Side } from '@agentic-chess/shared';

interface Props {
  side: Side;
  value: string;
  models: ModelInfo[];
  disabled: boolean;
  onChange: (id: string) => void;
}

export function ModelSelector({ side, value, models, disabled, onChange }: Props) {
  return (
    <label className="side-label">
      <span className={`swatch ${side}`} />
      {side === 'white' ? 'White' : 'Black'}:
      <select
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
      >
        {models.map((m) => (
          <option key={m.id} value={m.id}>
            {m.label}
          </option>
        ))}
      </select>
    </label>
  );
}
