import { Icon } from './Icon';

interface Props {
  value: number | undefined;
  onChange?: (value: number | null) => void;
}

/** Tap a star to rate, tap the same star again to clear. Read-only (plain glyphs) when no onChange. */
export function StarRating({ value = 0, onChange }: Props) {
  if (!onChange) {
    return (
      <span className="stars readonly" role="img" aria-label={`${value} étoile${value > 1 ? 's' : ''} sur 5`}>
        {[1, 2, 3, 4, 5].map((n) => (
          <span key={n} className={n <= value ? 'star on' : 'star'}>
            <Icon name="star" size={14} filled={n <= value} />
          </span>
        ))}
      </span>
    );
  }
  return (
    <div className="stars" role="radiogroup" aria-label="Note">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          className={n <= value ? 'star on' : 'star'}
          aria-label={`${n} étoile${n > 1 ? 's' : ''}`}
          aria-checked={n === value}
          role="radio"
          onClick={() => onChange(n === value ? null : n)}
        >
          <Icon name="star" size={22} filled={n <= value} />
        </button>
      ))}
    </div>
  );
}
