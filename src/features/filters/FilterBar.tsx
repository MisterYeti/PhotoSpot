import { useState } from 'react';
import { BOOTH_KINDS, BOOTH_KIND_LABELS, type BoothKind } from '../../domain/booth';
import { activeFilterCount, DISTANCE_STEPS } from '../../filters/filterState';
import type { VisitStatus } from '../../filters/specs';
import { useActions, useApp } from '../../store/hooks';
import { Icon } from '../../ui/Icon';
import { KIND_GLYPH } from '../../ui/kinds';

const STATUS_LABELS: Record<VisitStatus, string> = { all: 'Toutes', todo: 'À faire', done: 'Faites' };

interface Props {
  resultCount: number;
}

export function FilterBar({ resultCount }: Props) {
  const filters = useApp((s) => s.filters);
  const hasPosition = useApp((s) => Boolean(s.geo.position));
  const { setFilters, resetFilters } = useActions();
  const [open, setOpen] = useState(false);
  const active = activeFilterCount(filters);

  const toggleKind = (k: BoothKind) =>
    setFilters({ kinds: filters.kinds.includes(k) ? filters.kinds.filter((x) => x !== k) : [...filters.kinds, k] });

  return (
    <div className="filter-bar">
      <div className="search-row">
        <label className="search-field">
          <Icon name="search" size={18} />
          <input
            type="search"
            inputMode="search"
            enterKeyHint="search"
            placeholder="Ville, lieu, nom…"
            value={filters.query}
            onChange={(e) => setFilters({ query: e.target.value })}
          />
          {filters.query && (
            <button type="button" className="icon-btn ghost" aria-label="Effacer" onClick={() => setFilters({ query: '' })}>
              <Icon name="close" size={16} />
            </button>
          )}
        </label>
        <button
          type="button"
          className={`icon-btn filter-toggle ${open || active ? 'on' : ''}`}
          aria-expanded={open}
          aria-label="Filtres"
          onClick={() => setOpen((o) => !o)}
        >
          <Icon name="filter" size={18} />
          {active > 0 && <span className="badge">{active}</span>}
        </button>
      </div>

      {open && (
        <div className="filter-panel">
          <div className="chip-row">
            {(Object.keys(STATUS_LABELS) as VisitStatus[]).map((st) => (
              <button
                key={st}
                type="button"
                className={`chip ${filters.status === st ? 'on' : ''}`}
                onClick={() => setFilters({ status: st })}
              >
                {STATUS_LABELS[st]}
              </button>
            ))}
            <button
              type="button"
              className={`chip ${filters.favoritesOnly ? 'on' : ''}`}
              onClick={() => setFilters({ favoritesOnly: !filters.favoritesOnly })}
            >
              <Icon name="heart" size={14} filled={filters.favoritesOnly} /> Favoris
            </button>
          </div>

          <div className="chip-row">
            {BOOTH_KINDS.map((k) => (
              <button
                key={k}
                type="button"
                className={`chip kind-chip kind-${k} ${filters.kinds.includes(k) ? 'on' : ''}`}
                onClick={() => toggleKind(k)}
              >
                {KIND_GLYPH[k]} {BOOTH_KIND_LABELS[k]}
              </button>
            ))}
          </div>

          <div className="chip-row" aria-disabled={!hasPosition}>
            <span className="chip-label">Rayon</span>
            {DISTANCE_STEPS.map((km) => (
              <button
                key={String(km)}
                type="button"
                disabled={!hasPosition}
                className={`chip ${filters.maxKm === km ? 'on' : ''}`}
                onClick={() => setFilters({ maxKm: km })}
              >
                {km == null ? '∞' : `${km} km`}
              </button>
            ))}
          </div>

          <div className="filter-footer">
            <span className="mono">
              {resultCount} cabine{resultCount > 1 ? 's' : ''}
            </span>
            {active > 0 && (
              <button type="button" className="link-btn" onClick={resetFilters}>
                Réinitialiser
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
