import { useState } from 'react';
import type { BoothView } from '../../filters/specs';
import { directionsUrl, formatDistance } from '../../services/geo';
import { today } from '../../store/appStore';
import { useActions, useApp, useSelectedView } from '../../store/hooks';
import { boothAddressLine, formatDay } from '../../ui/format';
import { Icon } from '../../ui/Icon';
import { KindBadge } from '../../ui/KindBadge';
import { StarRating } from '../../ui/StarRating';

/** Bottom sheet with every detail of the selected booth + the couple's actions on it. */
export function BoothSheet() {
  const view = useSelectedView();
  // Keyed by booth: local drafts (note, expanded) reset naturally when the selection changes.
  return view ? <BoothSheetContent key={view.booth.id} view={view} /> : null;
}

function BoothSheetContent({ view }: { view: BoothView }) {
  const tab = useApp((s) => s.tab);
  const { select, toggleFavorite, setDone, setRating, setNote, setTab, removeCustomBooth, showToast } = useActions();
  const savedNote = view.state?.note ?? '';
  const [note, setNoteDraft] = useState(savedNote);
  const [expanded, setExpanded] = useState(false);
  const { booth, state, distanceKm } = view;
  const done = Boolean(state?.doneAt);
  const address = boothAddressLine(booth);

  const toggleDone = () => {
    setDone(booth.id, done ? null : today());
    if (!done) showToast('📸 Bien joué ! Cabine cochée');
  };

  return (
    <>
      {/* On the map, keep panning possible: tapping the map itself deselects. */}
      {tab !== 'map' && <div className="sheet-backdrop" onClick={() => select(null)} />}
      <section className={`sheet ${expanded ? 'expanded' : ''}`} role="dialog" aria-label={booth.name}>
        <button type="button" className="sheet-handle" aria-label="Agrandir" onClick={() => setExpanded((e) => !e)} />
        <header className="sheet-header">
          <div>
            <KindBadge kind={booth.kind} />
            <h2>{booth.name}</h2>
            {booth.venue && <p className="muted">{booth.venue}</p>}
          </div>
          <button type="button" className="icon-btn ghost" aria-label="Fermer" onClick={() => select(null)}>
            <Icon name="close" />
          </button>
        </header>

        <div className="sheet-actions">
          <a className="btn primary" href={directionsUrl(booth.location, booth.name)} target="_blank" rel="noreferrer">
            <Icon name="navigate" size={18} /> Y aller
            {distanceKm != null && <span className="mono"> · {formatDistance(distanceKm)}</span>}
          </a>
          <button
            type="button"
            className={`btn ${state?.favorite ? 'fav-on' : ''}`}
            aria-label={state?.favorite ? 'Retirer des favoris' : 'Ajouter aux favoris'}
            aria-pressed={Boolean(state?.favorite)}
            onClick={() => toggleFavorite(booth.id)}
          >
            <Icon name="heart" size={18} filled={state?.favorite} />
          </button>
          <button type="button" className={`btn ${done ? 'done-on' : ''}`} aria-pressed={done} onClick={toggleDone}>
            <Icon name="check" size={18} /> {done ? 'Fait' : 'À faire'}
          </button>
        </div>

        <div className="sheet-scroll">
          <dl className="facts">
            {address && <Fact label="Adresse" value={address} />}
            {booth.price && <Fact label="Prix" value={booth.price} />}
            {booth.format && <Fact label="Format" value={booth.format} />}
            {booth.payment && <Fact label="Paiement" value={booth.payment} />}
            {booth.openingHours && <Fact label="Horaires" value={booth.openingHours} />}
            {booth.operator && <Fact label="Opérateur" value={booth.operator} />}
          </dl>
          {booth.notes && <p className="booth-notes">{booth.notes}</p>}
          {booth.confidence === 'low' && (
            <p className="hint">⚠️ Info peu sûre : la cabine a peut-être bougé. Vérifiez avant d'y aller.</p>
          )}

          {done && (
            <div className="memory">
              <p className="mono">Faite le {formatDay(state!.doneAt!)}</p>
              <label className="field">
                <span>Date</span>
                <input
                  type="date"
                  value={state!.doneAt}
                  max={today()}
                  onChange={(e) => e.target.value && setDone(booth.id, e.target.value)}
                />
              </label>
              <StarRating value={state?.rating} onChange={(r) => setRating(booth.id, r)} />
            </div>
          )}

          <label className="field">
            <span>Notre note</span>
            <textarea
              rows={3}
              placeholder="Souvenir, astuce, pose à refaire…"
              value={note}
              onChange={(e) => setNoteDraft(e.target.value)}
              onBlur={() => note !== savedNote && setNote(booth.id, note)}
            />
          </label>

          <div className="sheet-links">
            {tab !== 'map' && (
              <button type="button" className="link-btn" onClick={() => setTab('map')}>
                <Icon name="map" size={16} /> Voir sur la carte
              </button>
            )}
            {booth.website && (
              <a className="link-btn" href={booth.website} target="_blank" rel="noreferrer">
                <Icon name="external" size={16} /> Site web
              </a>
            )}
            {booth.sourceUrls.map((u) => (
              <a key={u} className="link-btn mono small" href={u} target="_blank" rel="noreferrer">
                Source : {new URL(u).hostname.replace(/^www\./, '')}
              </a>
            ))}
            {booth.origin === 'user' && (
              <button
                type="button"
                className="link-btn danger"
                onClick={() => confirm(`Supprimer « ${booth.name} » ?`) && removeCustomBooth(booth.id)}
              >
                <Icon name="trash" size={16} /> Supprimer ce spot
              </button>
            )}
          </div>
        </div>
      </section>
    </>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}
