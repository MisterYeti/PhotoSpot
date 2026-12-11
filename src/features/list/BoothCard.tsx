import type { CSSProperties } from 'react';
import type { PhotoBooth } from '../../domain/booth';
import type { BoothView } from '../../filters/specs';
import { formatDistance } from '../../services/geo';
import { useActions } from '../../store/hooks';
import { Icon } from '../../ui/Icon';
import { KindBadge } from '../../ui/KindBadge';

/** Venue is redundant when the booth is simply named after it. */
function subtitle(b: PhotoBooth): string {
  const venue = b.venue && !b.venue.toLowerCase().startsWith(b.name.toLowerCase()) ? b.venue : undefined;
  return [venue, b.city].filter(Boolean).join(' · ');
}

export function BoothCard({ view, index }: { view: BoothView; index: number }) {
  const { booth, state, distanceKm } = view;
  const { select, toggleFavorite } = useActions();
  const done = Boolean(state?.doneAt);

  return (
    <article
      className={`booth-card ${done ? 'done' : ''}`}
      style={{ '--tilt': `${index % 2 ? 0.5 : -0.5}deg` } as CSSProperties}
    >
      <button type="button" className="booth-card-main" onClick={() => select(booth.id)}>
        <div className={`booth-thumb kind-${booth.kind}`} aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
        <div className="booth-card-body">
          <h3>{booth.name}</h3>
          <p className="muted">{subtitle(booth) || booth.address}</p>
          <div className="booth-card-meta">
            <KindBadge kind={booth.kind} />
            {booth.price && <span className="mono">{booth.price}</span>}
          </div>
        </div>
        <div className="booth-card-side">
          {distanceKm != null && <span className="distance mono">{formatDistance(distanceKm)}</span>}
        </div>
      </button>
      <button
        type="button"
        className={`icon-btn ghost fav-btn ${state?.favorite ? 'on' : ''}`}
        aria-label={state?.favorite ? 'Retirer des favoris' : 'Ajouter aux favoris'}
        aria-pressed={Boolean(state?.favorite)}
        onClick={() => toggleFavorite(booth.id)}
      >
        <Icon name="heart" filled={state?.favorite} />
      </button>
      {done && <span className="stamp">Fait !</span>}
    </article>
  );
}
