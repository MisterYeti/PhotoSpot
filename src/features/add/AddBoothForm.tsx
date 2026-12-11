import { useEffect, useState, type FormEvent } from 'react';
import { BOOTH_KINDS, BOOTH_KIND_LABELS, type BoothKind } from '../../domain/booth';
import type { GeocodeResult, Geocoder } from '../../services/Geocoder';
import { useActions, useApp, useAppStoreApi } from '../../store/hooks';
import { Icon } from '../../ui/Icon';
import { KIND_GLYPH } from '../../ui/kinds';

interface Draft {
  name: string;
  kind: BoothKind;
  venue: string;
  price: string;
  format: string;
  notes: string;
}

const EMPTY: Draft = { name: '', kind: 'retro_digital', venue: '', price: '', format: '', notes: '' };

/** Debounced address autocomplete against the injected Geocoder. */
function useAddressSearch(geocoder: Geocoder, query: string, enabled: boolean) {
  const store = useAppStoreApi();
  const [results, setResults] = useState<GeocodeResult[]>([]);
  const [error, setError] = useState<string | null>(null);
  const active = enabled && query.trim().length >= 3;

  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    const t = setTimeout(async () => {
      try {
        // Position read non-reactively: it is a ranking hint, re-querying on every GPS tick would spam the API.
        const r = await geocoder.search(query, store.getState().geo.position);
        if (cancelled) return;
        setResults(r);
        setError(null);
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : String(e));
      }
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [geocoder, query, active, store]);

  return active ? { results, error } : { results: [], error: null };
}

export function AddBoothForm({ geocoder }: { geocoder: Geocoder }) {
  const position = useApp((s) => s.geo.position);
  const { addCustomBooth, select, setTab, showToast } = useActions();
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [addressQuery, setAddressQuery] = useState('');
  const [place, setPlace] = useState<GeocodeResult | null>(null);
  const [locating, setLocating] = useState(false);
  const { results, error } = useAddressSearch(geocoder, addressQuery, !place);

  const patch = (p: Partial<Draft>) => setDraft((d) => ({ ...d, ...p }));

  const useMyPosition = async () => {
    if (!position) return showToast('Position inconnue — active la localisation');
    setLocating(true);
    try {
      const r = await geocoder.reverse(position);
      // Keep the precise GPS point (inside a mall, the street address is far away).
      const p: GeocodeResult = r ? { ...r, location: position } : { label: 'Ma position', location: position };
      setPlace(p);
      setAddressQuery(p.label);
    } catch {
      setPlace({ label: 'Ma position', location: position });
      setAddressQuery('Ma position');
    } finally {
      setLocating(false);
    }
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!place || !draft.name.trim()) return;
    const opt = (s: string) => s.trim() || undefined;
    const booth = addCustomBooth({
      name: draft.name.trim(),
      kind: draft.kind,
      location: place.location,
      address: place.street ?? (place.label !== 'Ma position' ? place.label : undefined),
      city: place.city,
      postcode: place.postcode,
      venue: opt(draft.venue),
      price: opt(draft.price),
      format: opt(draft.format),
      notes: opt(draft.notes),
    });
    setDraft(EMPTY);
    setPlace(null);
    setAddressQuery('');
    showToast('✨ Spot ajouté !');
    setTab('map');
    select(booth.id);
  };

  return (
    <form className="add-form" onSubmit={submit}>
      <h2 className="section-title">Nouveau spot</h2>
      <p className="muted">Une cabine dénichée ? Ajoute-la à votre carte.</p>

      <label className="field">
        <span>Nom *</span>
        <input required value={draft.name} onChange={(e) => patch({ name: e.target.value })} placeholder="Cabine du Café X" />
      </label>

      <fieldset className="field">
        <legend>Type</legend>
        <div className="chip-row">
          {BOOTH_KINDS.map((k) => (
            <button
              key={k}
              type="button"
              className={`chip kind-chip kind-${k} ${draft.kind === k ? 'on' : ''}`}
              onClick={() => patch({ kind: k })}
            >
              {KIND_GLYPH[k]} {BOOTH_KIND_LABELS[k]}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="field">
        <span>Emplacement *</span>
        <div className="search-row">
          <input
            value={addressQuery}
            placeholder="Adresse…"
            onChange={(e) => {
              setAddressQuery(e.target.value);
              setPlace(null);
            }}
          />
          <button type="button" className="btn" onClick={useMyPosition} disabled={locating}>
            <Icon name="locate" size={18} /> {locating ? '…' : 'Ici'}
          </button>
        </div>
        {place && <p className="ok mono small">✓ {place.label}</p>}
        {error && <p className="hint">{error}</p>}
        {!place && results.length > 0 && (
          <ul className="suggestions">
            {results.map((r) => (
              <li key={r.label}>
                <button
                  type="button"
                  onClick={() => {
                    setPlace(r);
                    setAddressQuery(r.label);
                  }}
                >
                  {r.label}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <label className="field">
        <span>Lieu (bar, ciné, centre commercial…)</span>
        <input value={draft.venue} onChange={(e) => patch({ venue: e.target.value })} />
      </label>

      <div className="field-row">
        <label className="field">
          <span>Prix</span>
          <input value={draft.price} onChange={(e) => patch({ price: e.target.value })} placeholder="5 €" />
        </label>
        <label className="field">
          <span>Format</span>
          <input value={draft.format} onChange={(e) => patch({ format: e.target.value })} placeholder="4 poses N&B" />
        </label>
      </div>

      <label className="field">
        <span>Infos</span>
        <textarea rows={3} value={draft.notes} onChange={(e) => patch({ notes: e.target.value })} />
      </label>

      <button type="submit" className="btn primary block" disabled={!place || !draft.name.trim()}>
        <Icon name="plus" size={18} /> Ajouter à la carte
      </button>
    </form>
  );
}
