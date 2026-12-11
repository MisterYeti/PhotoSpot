import { AddBoothForm } from './features/add/AddBoothForm';
import { BoothSheet } from './features/detail/BoothSheet';
import { FilterBar } from './features/filters/FilterBar';
import { BoothList } from './features/list/BoothList';
import { MapView } from './features/map/MapView';
import { SettingsView } from './features/settings/SettingsView';
import type { Geocoder } from './services/Geocoder';
import type { Tab } from './store/appStore';
import { useActions, useApp, useVisibleViews } from './store/hooks';
import { Icon, type IconName } from './ui/Icon';

const TABS: { id: Tab; label: string; icon: IconName }[] = [
  { id: 'map', label: 'Carte', icon: 'map' },
  { id: 'list', label: 'Liste', icon: 'list' },
  { id: 'add', label: 'Ajouter', icon: 'plus' },
  { id: 'settings', label: 'Nous', icon: 'heart' },
];

export function App({ geocoder }: { geocoder: Geocoder }) {
  const tab = useApp((s) => s.tab);
  const loadStatus = useApp((s) => s.loadStatus);
  const loadError = useApp((s) => s.loadError);
  const toast = useApp((s) => s.toast);
  const { setTab, select } = useActions();
  const views = useVisibleViews();
  const browsing = tab === 'map' || tab === 'list';

  return (
    <div className="app">
      <header className="app-header">
        <h1>
          Photo<span>Spot</span>
        </h1>
        <p className="tagline">cabines photo · pellicule & bisous</p>
      </header>

      {browsing && <FilterBar resultCount={views.length} />}

      <main className="app-main">
        {loadStatus === 'loading' && <div className="loader mono">Développement en cours…</div>}
        {loadStatus === 'error' && (
          <div className="empty">
            <p>Oups, impossible de charger les cabines.</p>
            <p className="mono small">{loadError}</p>
            <button type="button" className="btn" onClick={() => location.reload()}>
              Réessayer
            </button>
          </div>
        )}
        {loadStatus === 'ready' && (
          <>
            {/* The map stays mounted (expensive to rebuild); it is only hidden. */}
            <div className={`pane ${tab === 'map' ? '' : 'hidden'}`}>
              <MapView views={views} active={tab === 'map'} />
            </div>
            {tab === 'list' && (
              <div className="pane scroll">
                <BoothList views={views} />
              </div>
            )}
            {tab === 'add' && (
              <div className="pane scroll">
                <AddBoothForm geocoder={geocoder} />
              </div>
            )}
            {tab === 'settings' && (
              <div className="pane scroll">
                <SettingsView />
              </div>
            )}
          </>
        )}
      </main>

      <BoothSheet />

      <nav className="tab-bar">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            className={tab === t.id ? 'on' : ''}
            aria-current={tab === t.id ? 'page' : undefined}
            onClick={() => {
              // Switching tab from the bar closes the sheet ("Voir sur la carte" keeps it, via setTab only).
              select(null);
              setTab(t.id);
            }}
          >
            <Icon name={t.icon} size={22} filled={t.id === 'settings' && tab === t.id} />
            <span>{t.label}</span>
          </button>
        ))}
      </nav>

      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </div>
  );
}
