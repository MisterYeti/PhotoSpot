import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import { App } from './App';
import { StaticBoothRepository } from './data/BoothRepository';
import { IndexedDbUserDataRepository } from './data/UserDataRepository';
import { BanGeocoder } from './services/Geocoder';
import { GeolocationService } from './services/GeolocationService';
import { createAppStore } from './store/appStore';
import { StoreContext } from './store/hooks';
import './styles/index.css';

// ── Composition root: the only place that knows concrete implementations. ──
const store = createAppStore({
  booths: new StaticBoothRepository(),
  userData: new IndexedDbUserDataRepository(),
  geolocation: new GeolocationService(),
});
const geocoder = new BanGeocoder();

void store.getState().init();

// Auto-update: a new version is activated on next launch, no prompt needed for a 2-user app.
registerSW({ immediate: true });

// Ask iOS not to evict IndexedDB under storage pressure.
void navigator.storage?.persist?.();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <StoreContext.Provider value={store}>
      <App geocoder={geocoder} />
    </StoreContext.Provider>
  </StrictMode>,
);
