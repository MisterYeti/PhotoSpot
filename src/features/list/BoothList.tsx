import type { BoothView } from '../../filters/specs';
import { useActions, useAllViews, useApp } from '../../store/hooks';
import { progress } from '../../store/selectors';
import { BoothCard } from './BoothCard';

export function BoothList({ views }: { views: BoothView[] }) {
  const all = useAllViews();
  const geoStatus = useApp((s) => s.geo.status);
  const { resetFilters, setFilters } = useActions();
  const p = progress(all);

  return (
    <div className="list-view">
      <div className="progress-strip">
        <span className="mono">
          {p.done} / {p.total} cabines faites
        </span>
        <div className="progress-bar" aria-hidden="true">
          <div style={{ width: `${p.total ? (p.done / p.total) * 100 : 0}%` }} />
        </div>
      </div>

      {geoStatus === 'denied' && (
        <p className="hint">📍 Active la localisation pour trier par distance.</p>
      )}

      {views.length === 0 ? (
        <div className="empty">
          <p>Aucune cabine ne correspond.</p>
          <button
            type="button"
            className="btn"
            onClick={() => {
              resetFilters();
              setFilters({ query: '' });
            }}
          >
            Tout afficher
          </button>
        </div>
      ) : (
        <ul className="booth-list">
          {views.map((v, i) => (
            <li key={v.booth.id}>
              <BoothCard view={v} index={i} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
