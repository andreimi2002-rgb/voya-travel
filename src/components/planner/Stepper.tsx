import { Icon } from '../brand/Icon.tsx';

type StepperProps = {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  /** Ex.: „adulți” — folosit în etichetele butoanelor pentru cititoarele de ecran. */
  unit: string;
  invalid?: boolean;
  describedBy?: string;
};

/** Câmp numeric cu butoane − / +. Rămâne un input editabil, deci funcționează și cu tastatura. */
export function Stepper({ id, label, value, min, max, onChange, unit, invalid, describedBy }: StepperProps) {
  const safe = Number.isFinite(value) ? value : min;
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className={`stepper${invalid ? ' is-invalid' : ''}`}>
        <button type="button" onClick={() => onChange(Math.max(min, safe - 1))} disabled={safe <= min} aria-label={`Scade numărul de ${unit}`} aria-controls={id}>
          <Icon name="minus" size={18} />
        </button>
        <input id={id} type="number" inputMode="numeric" min={min} max={max} step={1}
          value={Number.isFinite(value) ? value : ''} aria-invalid={invalid || undefined} aria-describedby={describedBy}
          onChange={e => onChange(e.target.value === '' ? Number.NaN : Number(e.target.value))} />
        <button type="button" onClick={() => onChange(Math.min(max, safe + 1))} disabled={safe >= max} aria-label={`Crește numărul de ${unit}`} aria-controls={id}>
          <Icon name="plus" size={18} />
        </button>
      </div>
    </div>
  );
}
