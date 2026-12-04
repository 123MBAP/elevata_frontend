import * as React from 'react';
import { Field, Select } from './ui';
import {
  RWANDA_LEVELS,
  RwandaAddress,
  RwandaLevel,
  rwandaOptions,
  setRwandaLevel,
  useRwandaLocations
} from '../../lib/rwandaLocations';

type SelectComponent = React.ComponentType<React.SelectHTMLAttributes<HTMLSelectElement>>;

interface RwandaLocationSelectorProps {
  value: RwandaAddress;
  /** Receives the whole address; levels below a changed one are cleared. */
  onChange: (next: RwandaAddress) => void;
  required?: boolean;
  disabled?: boolean;
  /** Prefix for the select ids (labels point at them). */
  idPrefix?: string;
  /** Use the page's own select style (e.g. AuthSelect on the auth pages). */
  selectComponent?: SelectComponent;
  /** Errors per level, shown under the matching select. */
  errors?: Partial<Record<RwandaLevel, React.ReactNode>>;
}

const LABELS: Record<RwandaLevel, string> = {
  province: 'Province',
  district: 'District',
  sector: 'Sector',
  cell: 'Cell',
  village: 'Village'
};

/**
 * Province › District › Sector › Cell › Village, covering all of Rwanda.
 * Renders one field per level with no wrapper, so the parent decides the grid.
 */
export default function RwandaLocationSelector({
  value,
  onChange,
  required = false,
  disabled = false,
  idPrefix = 'rw',
  selectComponent: SelectControl = Select,
  errors
}: RwandaLocationSelectorProps) {
  const { tree, loading, error } = useRwandaLocations();

  return (
    <>
      {RWANDA_LEVELS.map((level, index) => {
        const parent = index > 0 ? RWANDA_LEVELS[index - 1] : null;
        const options = rwandaOptions(tree, level, value);
        const current = value[level];
        const waitingForParent = Boolean(parent && !value[parent]);
        // Keep a saved value visible even if it is not in the official list.
        const showCurrentAsExtra = Boolean(current) && Boolean(tree) && !options.includes(current);

        const placeholder = loading
          ? 'Loading locations…'
          : waitingForParent && parent
            ? `Choose a ${LABELS[parent].toLowerCase()} first`
            : `Select ${LABELS[level].toLowerCase()}…`;

        return (
          <Field
            key={level}
            label={LABELS[level]}
            htmlFor={`${idPrefix}-${level}`}
            required={required}
            error={errors?.[level] || (index === 0 ? error : undefined)}
            hint={!waitingForParent && !loading && options.length > 0 && level !== 'province' ? `${options.length} options` : undefined}
          >
            <SelectControl
              id={`${idPrefix}-${level}`}
              name={level}
              required={required}
              disabled={disabled || loading || Boolean(error) || waitingForParent}
              value={current}
              onChange={(event) => onChange(setRwandaLevel(value, level, event.target.value))}
            >
              <option value="" disabled>
                {placeholder}
              </option>
              {showCurrentAsExtra && <option value={current}>{current} (not in official list)</option>}
              {options.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </SelectControl>
          </Field>
        );
      })}
    </>
  );
}
